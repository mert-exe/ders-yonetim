import type { ReactNode } from 'react';
import { SON_HAFTA, kalanGun } from '@/lib/tipler';

// 14 haftalık dönem: slaytı yüklenen haftalar dolu görünür.
export function DonemCizgisi({ haftalar }: { haftalar: number[] }) {
  return (
    <div
      className="donem"
      role="img"
      aria-label={`${SON_HAFTA} haftanın ${haftalar.length} haftasında slayt var`}
    >
      {Array.from({ length: SON_HAFTA }, (_, sira) => (
        <span
          key={sira}
          className={haftalar.includes(sira + 1) ? 'dolu' : undefined}
          style={{ animationDelay: `${sira * 45}ms` }}
        />
      ))}
    </div>
  );
}

export function TarihKutusu({ tarih, renk }: { tarih: string; renk: number }) {
  const parca = (secenek: Intl.DateTimeFormatOptions) =>
    new Date(tarih).toLocaleDateString('tr-TR', { ...secenek, timeZone: 'Europe/Istanbul' });
  return (
    <time className={`tarih-kutusu renk-${renk}`} dateTime={tarih}>
      <b>{parca({ day: 'numeric' })}</b>
      {parca({ month: 'short' })}
    </time>
  );
}

export function KalanSure({ tarih }: { tarih: string }) {
  const gecti = new Date(tarih).getTime() < Date.now();
  const gun = kalanGun(tarih);
  if (gecti) return <Rozet tur="gecti">{gun === 0 ? 'Bugün doldu' : `${-gun} gün geçti`}</Rozet>;
  if (gun === 0) return <Rozet tur="yakin">Bugün son gün</Rozet>;
  return <Rozet tur={gun <= 3 ? 'yakin' : 'normal'}>{gun} gün kaldı</Rozet>;
}

export function Rozet({ tur, children }: { tur: 'normal' | 'yakin' | 'gecti' | 'tamam'; children: ReactNode }) {
  return <span className={`rozet rozet-${tur}`}>{children}</span>;
}

export function PuanHalkasi({ puan }: { puan: number | null }) {
  if (puan === null) return <span className="puan-bekliyor">Puanlanmadı</span>;
  return (
    <span className="puan-halkasi">
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9" pathLength="100" />
        <circle cx="18" cy="18" r="15.9" pathLength="100" strokeDasharray={`${puan} 100`} />
      </svg>
      <b>{puan}</b>
    </span>
  );
}

export function OranCubugu({ deger, toplam, etiket }: { deger: number; toplam: number; etiket: string }) {
  const oran = toplam ? Math.min(100, Math.round((deger / toplam) * 100)) : 0;
  return (
    <div className="oran">
      <span>{etiket}</span>
      <div><i style={{ width: `${oran}%` }} /></div>
    </div>
  );
}
