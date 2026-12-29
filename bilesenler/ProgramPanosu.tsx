'use client';

import { useEffect, useRef, useState } from 'react';

interface Blok {
  ad: string;
  renk: number;
  gun: number;
  saat: number;
  sure: number;
}

const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];

const HAFTA: Blok[] = [
  { ad: 'Veritabanı', renk: 0, gun: 0, saat: 0, sure: 2 },
  { ad: 'Laboratuvar', renk: 1, gun: 3, saat: 0, sure: 3 },
  { ad: 'Algoritma', renk: 2, gun: 2, saat: 0, sure: 2 },
  { ad: 'İngilizce', renk: 3, gun: 4, saat: 1, sure: 2 },
  { ad: 'Web', renk: 4, gun: 1, saat: 2, sure: 2 },
  { ad: 'Matematik', renk: 1, gun: 3, saat: 4, sure: 2 },
  { ad: 'Ağlar', renk: 3, gun: 0, saat: 4, sure: 2 },
  { ad: 'Proje', renk: 0, gun: 1, saat: 5, sure: 3 },
  { ad: 'İstatistik', renk: 4, gun: 2, saat: 5, sure: 2 },
  { ad: 'Fizik', renk: 2, gun: 4, saat: 5, sure: 2 },
];

const KISA: Blok[] = [
  [0, 0], [1, 1], [2, 0], [3, 2], [4, 1], [0, 2], [2, 3], [4, 3], [1, 3],
].map(([gun, saat], sira) => ({ ad: '', renk: sira % 5, gun, saat, sure: 1 }));

const bekle = (ms: number) => new Promise((bitti) => setTimeout(bitti, ms));
const rastgele = (sinir: number) => Math.floor(Math.random() * sinir);

// Kendi kendini düzenleyen haftalık ders programı: bir ders başka bir dersin
// saatine girer, iki ders çakışır, yerinden olan ders boşalan saate geçer.
// Süs amaçlıdır; veritabanındaki derslerin gerçek saatlerini göstermez.
export function ProgramPanosu({ dersler }: { dersler?: { ad: string; renk: number }[] }) {
  const kisa = dersler !== undefined;
  const satir = kisa ? 4 : 8;
  const [bloklar, setBloklar] = useState<Blok[]>(() =>
    kisa ? KISA.map((blok, sira) => ({ ...blok, ...dersler[sira] })) : HAFTA,
  );
  // Çakışmasız son program. Animasyon çakışma anında durdurulup yeniden
  // başlatılsa da döngü her zaman geçerli bir programdan devam eder.
  const program = useRef(bloklar);
  const [cakisan, setCakisan] = useState<number[]>([]);
  const [duruyor, setDuruyor] = useState(false);

  useEffect(() => {
    if (duruyor || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let iptal = false;

    async function calis() {
      await bekle(1800);
      while (!iptal) {
        const guncel = program.current;
        const gelen = rastgele(guncel.length);
        const adaylar = guncel
          .map((_, sira) => sira)
          .filter((sira) => sira !== gelen && guncel[sira].sure === guncel[gelen].sure);
        const giden = adaylar[rastgele(adaylar.length)];
        const { gun: eskiGun, saat: eskiSaat } = guncel[gelen];
        const { gun, saat } = guncel[giden];

        // 1. Ders dolu bir saate girer ve çakışır.
        const cakismali = guncel.map((blok, sira) => (sira === gelen ? { ...blok, gun, saat } : blok));
        program.current = cakismali.map((blok, sira) =>
          sira === giden ? { ...blok, gun: eskiGun, saat: eskiSaat } : blok,
        );
        setCakisan([gelen, giden]);
        setBloklar(cakismali);
        await bekle(1150);

        // 2. Yerinden olan ders boşalan saate geçer.
        setBloklar(program.current);
        setCakisan([]);
        await bekle(2200);
      }
    }

    calis();
    return () => {
      iptal = true;
    };
  }, [duruyor]);

  return (
    <div className={kisa ? 'pano pano-kisa' : 'pano'}>
      <div aria-hidden="true">
        {!kisa && (
          <div className="pano-gunler">
            {GUNLER.map((gun) => <span key={gun}>{gun}</span>)}
          </div>
        )}
        <div className="pano-izgara" style={{ backgroundSize: `20% ${100 / satir}%` }}>
          {bloklar.map((blok, sira) => (
            <div
              key={sira}
              className={`pano-blok${cakisan.includes(sira) ? ' cakisiyor' : ''}${cakisan[0] === sira ? ' gelen' : ''}`}
              style={{
                height: `${(blok.sure / satir) * 100}%`,
                transform: `translate(${blok.gun * 100}%, ${(blok.saat / blok.sure) * 100}%)`,
              }}
            >
              <div className="pano-dusus" style={{ animationDelay: `${sira * 90}ms` }}>
                <div className={`pano-kart renk-${blok.renk}`}>{blok.ad}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className="pano-dugme" onClick={() => setDuruyor(!duruyor)}>
        {duruyor ? 'Animasyonu başlat' : 'Animasyonu durdur'}
      </button>
    </div>
  );
}
