import Link from 'next/link';
import type { ReactNode } from 'react';
import { cikisYap } from '@/app/eylemler';
import { oturumGerekli } from '@/lib/oturum';
import { ROL_ADI, adSoyad } from '@/lib/tipler';

export default async function KorumaliDuzen({ children }: { children: ReactNode }) {
  const { kullanici } = await oturumGerekli();
  return (
    <>
      <header>
        <nav>
          <Link href="/dersler">Dersler</Link>
          {kullanici.rol !== 'yonetici' && <Link href="/derslerim">Derslerim</Link>}
          {kullanici.rol === 'ogrenci' && <Link href="/teslimlerim">Teslimlerim</Link>}
          {kullanici.rol === 'yonetici' && <Link href="/yonetim">Yönetim</Link>}
        </nav>
        <form action={cikisYap}>
          <span>{adSoyad(kullanici)} ({ROL_ADI[kullanici.rol]})</span>
          <button>Çıkış yap</button>
        </form>
      </header>
      <main>{children}</main>
    </>
  );
}
