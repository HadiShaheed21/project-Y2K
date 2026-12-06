import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Products — PROJECT Y2K',
  description: 'Shop electronics and gadgets at PROJECT Y2K',
};

export default function CategoryLayout({ children }: { children: ReactNode }) {
  return children;
}
