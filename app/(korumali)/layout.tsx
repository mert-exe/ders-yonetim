import type { ReactNode } from 'react';
import { cikisYap } from '@/app/eylemler';
import { Navigasyon } from '@/bilesenler/Navigasyon';
import { oturumGerekli } from '@/lib/oturum';
import { ROL_ADI, adSoyad } from '@/lib/tipler';

export default async function KorumaliDuzen({ children }: { children: ReactNode }) {
  const { kullanici } = await oturumGerekli();
  return (
    <>
      <header>
        <Navigasyon rol={kullanici.rol} />
        <form action={cikisYap}>
          <span>{adSoyad(kullanici)} ({ROL_ADI[kullanici.rol]})</span>
          <button>Çıkış yap</button>
        </form>
      </header>
      <main>{children}</main>
    </>
  );
}
