'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Rol } from '@/lib/tipler';

export function Navigasyon({ rol }: { rol: Rol }) {
  const yol = usePathname();
  const baglantilar = [
    { href: '/panel', ad: 'Ana sayfa' },
    { href: '/dersler', ad: 'Dersler' },
    ...(rol !== 'yonetici' ? [{ href: '/derslerim', ad: 'Derslerim' }] : []),
    ...(rol === 'ogrenci' ? [{ href: '/teslimlerim', ad: 'Teslimlerim' }] : []),
    ...(rol === 'yonetici' ? [{ href: '/yonetim', ad: 'Yönetim' }] : []),
  ];
  return (
    <nav>
      {baglantilar.map(({ href, ad }) => (
        <Link
          key={href}
          href={href}
          aria-current={yol === href || yol.startsWith(`${href}/`) ? 'page' : undefined}
        >
          {ad}
        </Link>
      ))}
    </nav>
  );
}
