import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const source=fs.readFileSync('src/lib/payments/razorpay.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const localRequire=(id)=>id==='@/lib/currency'?{toInrPaise:(amount)=>{if(!Number.isFinite(amount)||amount<0)throw new Error('INR amount must be a non-negative number.');return Math.round((amount+Number.EPSILON)*100);}}:require(id);
const mod={exports:{}}; new Function('require','module','exports',js)(localRequire,mod,mod.exports);
const {getRazorpayTestConfig,verifyCheckoutSignature,verifyWebhookSignature,toRazorpayPaise}=mod.exports;
const hmac=(data,secret)=>createHmac('sha256',secret).update(data).digest('hex');
test('configuration fails closed for missing, live or invalid credentials',()=>{
 assert.equal(getRazorpayTestConfig({}),null);
 assert.equal(getRazorpayTestConfig({RAZORPAY_MODE:'live',RAZORPAY_KEY_ID:'rzp_test_a',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'hook'}),null);
 assert.equal(getRazorpayTestConfig({RAZORPAY_KEY_ID:'rzp_live_a',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'hook'}),null);
 assert.equal(getRazorpayTestConfig({RAZORPAY_KEY_ID:'rzp_test_a',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'hook'}).keyId,'rzp_test_a');
});
test('INR amounts are converted to integer paise without floating-point drift',()=>{
 assert.equal(toRazorpayPaise(1499),149900);
 assert.equal(toRazorpayPaise(0.1+0.2),30);
 assert.throws(()=>toRazorpayPaise(-1),/non-negative/);
});
test('checkout verification uses the trusted order id and rejects tampering',()=>{
 const signature=hmac('order_123|pay_456','secret');
 assert.equal(verifyCheckoutSignature('order_123','pay_456',signature,'secret'),true);
 assert.equal(verifyCheckoutSignature('order_999','pay_456',signature,'secret'),false);
 assert.equal(verifyCheckoutSignature('order_123','pay_456','bad','secret'),false);
});
test('webhook verification checks exact raw bytes',()=>{
 const raw=Buffer.from('{"a":1}');const signature=hmac(raw,'hook');
 assert.equal(verifyWebhookSignature(raw,signature,'hook'),true);
 assert.equal(verifyWebhookSignature(Buffer.from('{ "a":1}'),signature,'hook'),false);
 assert.equal(verifyWebhookSignature(raw,signature,'wrong'),false);
});
test('payment routes fail closed when test credentials are unavailable',async()=>{
 for (const file of ['src/app/api/checkout/create-order/route.ts','src/app/api/payments/razorpay/verify/route.ts','src/app/api/webhooks/razorpay/route.ts']) {
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  class PaymentConfigurationError extends Error {}
  const routeRequire=(id)=>{
   if(id==='@/lib/payments/server') return {PaymentConfigurationError,getPaymentConfig:()=>{throw new PaymentConfigurationError('missing test credentials')},getPaymentServiceClient:()=>{throw new Error('not reached')},basicAuth:()=>''};
   if(id==='@/lib/supabase/cms/repository') return {readPublicCmsSnapshot:async()=>({})};
   if(id==='@/lib/supabase/cms/mappers') return {mapCmsSnapshotToLocalShape:()=>({products:[]})};
   if(id==='@/lib/validate-order-catalog') return {validateOrderCatalog:()=>null};
   if(id==='@/lib/currency') return {toInrPaise:(amount)=>Math.round(amount*100)};
   if(id==='@/lib/supabase/server') return {createClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'test-customer',is_anonymous:false}}})}})};
   if(id==='@/lib/payments/razorpay') return {verifyCheckoutSignature:()=>false,verifyWebhookSignature:()=>false};
   return require(id);
  };
  const route={exports:{}};new Function('require','module','exports',output)(routeRequire,route,route.exports);
  assert.equal((await route.exports.POST()).status,503);
 }
});
