import type { ReactNode } from 'react';
import { ProgramPanosu } from '@/bilesenler/ProgramPanosu';

export function GirisDuzeni({ children }: { children: ReactNode }) {
  return (
    <div className="giris">
      <div className="giris-pano">
        <p className="giris-ad">Ders Yönetim Sistemi</p>
        <ProgramPanosu />
      </div>
      <main className="giris-form">{children}</main>
    </div>
  );
}
