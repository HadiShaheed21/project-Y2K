import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const requireDependency = createRequire(import.meta.url);
let remote = true;
let failure = false;
const provider = () => null;
const seed = { products: [] };
const deps = {
  'next/headers': { cookies: async () => ({ get: () => undefined }), headers: async () => ({ get: () => 'en' }) },
  '@/lib/i18n': { I18nProvider: provider },
  '@/ui/common/Navbar': { Navbar: provider },
  '@/ui/common/Footer': { Footer: provider },
  '@/context/CartContext': { CartProvider: provider },
  '@/context/WishlistContext': { WishlistProvider: provider },
  '@/context/StorefrontDataContext': { StorefrontDataProvider: provider },
  '@/lib/admin-repository': { createSeedStore: () => seed },
  '@/lib/development-catalog': { createDevelopmentCatalog: () => ({ products: [{ id: 'preview-only' }] }) },
  '@/lib/supabase/config': { getSupabasePublicConfig: () => remote ? { url: 'https://example.test' } : null },
  '@/lib/storefront-data-source': { isSupabaseStorefrontEnabled: () => remote },
  '@/lib/supabase/cms/mappers': { mapCmsSnapshotToLocalShape: snapshot => snapshot },
  '@/lib/supabase/cms/repository': { readPublicCmsSnapshot: async () => { if (failure) throw new Error('catalog unavailable'); return { products: [] }; } },
};
const source = fs.readFileSync('src/app/(customer)/layout.tsx', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const moduleValue = { exports: {} };
new Function('require', 'module', 'exports', compiled)(name => deps[name] ?? requireDependency(name), moduleValue, moduleValue.exports);
const layout = moduleValue.exports.default;
const providerProps = tree => tree.props.children.props.children.props;

test('Supabase catalog errors do not fall back to seed products', async () => {
  remote = true; failure = true;
  await assert.rejects(layout({ children: null }), /catalog unavailable/);
});

test('an empty Supabase catalog remains empty and local mode remains available', async () => {
  remote = true; failure = false;
  let props = providerProps(await layout({ children: null }));
  assert.deepEqual(props.initialStore.products, []);
  remote = false;
  props = providerProps(await layout({ children: null }));
  assert.equal(props.initialStore, seed);
});

test('illustrative catalog is used only in development without a database', async () => {
  const previous = process.env.NODE_ENV;
  remote = false;
  process.env.NODE_ENV = 'development';
  assert.equal(providerProps(await layout({ children: null })).initialStore.products[0].id, 'preview-only');
  process.env.NODE_ENV = 'production';
  assert.equal(providerProps(await layout({ children: null })).initialStore, seed);
  if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
});
