import Link from 'next/link';
import type { ReactNode } from 'react';
import { DonemCizgisi, KalanSure, OranCubugu, TarihKutusu } from '@/bilesenler/Gostergeler';
import { ProgramPanosu } from '@/bilesenler/ProgramPanosu';
import { oturumGerekli } from '@/lib/oturum';
import { dersOzetleri, type DersOzeti } from '@/lib/ozet';
import { adSoyad, basHarfler, dersRengi, tarihYaz } from '@/lib/tipler';

type OdevSatiri = DersOzeti['odevler'][number] & { ders: DersOzeti };

export default async function PanelSayfasi() {
  const { kullanici } = await oturumGerekli();
  const butunDersler = await dersOzetleri();
  const dersler = butunDersler.filter((ders) => {
    if (kullanici.rol === 'ogrenci') return ders.ogrenciler.includes(kullanici.id);
    if (kullanici.rol === 'ogretmen') return ders.ogretmen_id === kullanici.id;
    return true;
  });
  const odevler = dersler
    .flatMap((ders) => ders.odevler.map((odev) => ({ ...odev, ders })))
    .sort((a, b) => a.son_teslim.localeCompare(b.son_teslim));
  const bekleyenler = odevler.flatMap((odev) =>
    odev.teslimler.filter((teslim) => teslim.puan === null).map((teslim) => ({ teslim, odev })),
  );
  const slaytlar = dersler
    .flatMap((ders) => ders.slaytlar.map((slayt) => ({ ...slayt, ders })))
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  let ozet: string;
  if (kullanici.rol === 'ogrenci') {
    const kalan = odevler.filter((odev) => odev.teslimler.length === 0).length;
    ozet = `${dersler.length} derse kayıtlısınız. ${kalan ? `${kalan} ödev teslim etmenizi bekliyor.` : 'Teslim bekleyen ödeviniz yok.'}`;
  } else {
    ozet = `${kullanici.rol === 'ogretmen' ? `${dersler.length} ders veriyorsunuz.` : `Dönemde ${dersler.length} ders açık.`} ${
      bekleyenler.length ? `${bekleyenler.length} teslim puanlanmayı bekliyor.` : 'Puanlanmayı bekleyen teslim yok.'
    }`;
  }

  return (
    <>
      <div className="karsilama">
        <div>
          <h1>Merhaba, {kullanici.ad.charAt(0).toLocaleUpperCase('tr') + kullanici.ad.slice(1)}</h1>
          <p>{ozet}</p>
        </div>
        <ProgramPanosu dersler={dersler.map((ders) => ({ ad: ders.ad, renk: dersRengi(ders.id) }))} />
      </div>

      <div className="panel">
        {kullanici.rol === 'ogrenci' ? (
          <OgrenciPaneli odevler={odevler} butunDersler={butunDersler} />
        ) : (
          <Bolum baslik="Puanlanmayı bekleyenler" bos="Bütün teslimler puanlandı." dolu={bekleyenler.length > 0}>
            <ul className="akis">
              {bekleyenler.slice(0, 6).map(({ teslim, odev }) => (
                <li key={teslim.id}>
                  <span className={`kisi-isareti renk-${dersRengi(odev.ders.id)}`} aria-hidden="true">
                    {teslim.ogrenci ? basHarfler(teslim.ogrenci) : '?'}
                  </span>
                  <div>
                    <Link href={`/dersler/${odev.ders.id}#odev-${odev.id}`}>{odev.baslik}</Link>
                    <p>{teslim.ogrenci ? adSoyad(teslim.ogrenci) : 'Kaydı silinmiş öğrenci'}, {tarihYaz(teslim.teslim_tarihi)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Bolum>
        )}

        <Bolum baslik="Son yüklenen slaytlar" bos="Henüz slayt yok." dolu={slaytlar.length > 0}>
          <ul className="akis">
            {slaytlar.map((slayt) => (
              <li key={slayt.id}>
                <span className={`hafta-isareti renk-${dersRengi(slayt.ders.id)}`}>{slayt.hafta}</span>
                <div>
                  <a href={`/slaytlar/${slayt.id}`} target="_blank" rel="noopener noreferrer">{slayt.baslik}</a>
                  <p>{slayt.ders.ad}, {slayt.hafta}. hafta</p>
                </div>
              </li>
            ))}
          </ul>
        </Bolum>
      </div>

      <section>
        <h2>{kullanici.rol === 'yonetici' ? 'Derslerin durumu' : 'Derslerim'}</h2>
        {dersler.length === 0 && <p>Gösterilecek ders yok. <Link href="/dersler">Dersler sayfasını açın</Link></p>}
        <ul className="durum">
          {dersler.map((ders) => <DersDurumu key={ders.id} ders={ders} ogrenci={kullanici.rol === 'ogrenci'} />)}
        </ul>
      </section>
    </>
  );
}

// Kaydı silinen öğrencinin eski puanları da ortalamaya girer.
function OgrenciPaneli({ odevler, butunDersler }: { odevler: OdevSatiri[]; butunDersler: DersOzeti[] }) {
  const kalanlar = odevler.filter((odev) => odev.teslimler.length === 0);
  const puanlar = butunDersler
    .flatMap((ders) => ders.odevler)
    .flatMap((odev) => odev.teslimler)
    .flatMap((teslim) => (teslim.puan === null ? [] : [teslim.puan]));
  const ortalama = puanlar.reduce((toplam, puan) => toplam + puan, 0) / puanlar.length;
  return (
    <Bolum baslik="Teslim bekleyen ödevler" bos="Bütün ödevlerinizi teslim ettiniz." dolu={kalanlar.length > 0}>
      <ul className="akis">
        {kalanlar.slice(0, 6).map((odev) => (
          <li key={odev.id}>
            <TarihKutusu tarih={odev.son_teslim} renk={dersRengi(odev.ders.id)} />
            <div>
              <Link href={`/dersler/${odev.ders.id}#odev-${odev.id}`}>{odev.baslik}</Link>
              <p>{odev.ders.ad}</p>
            </div>
            <KalanSure tarih={odev.son_teslim} />
          </li>
        ))}
      </ul>
      {puanlar.length > 0 && (
        <p className="panel-notu">
          Puan ortalamanız <b>{ortalama.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</b>.{' '}
          <Link href="/teslimlerim">Bütün puanlarınızı görün</Link>
        </p>
      )}
    </Bolum>
  );
}

function Bolum({ baslik, dolu, bos, children }: {
  baslik: string;
  dolu: boolean;
  bos: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2>{baslik}</h2>
      {!dolu && <p>{bos}</p>}
      {children}
    </section>
  );
}

function DersDurumu({ ders, ogrenci }: { ders: DersOzeti; ogrenci: boolean }) {
  const teslim = ders.odevler.reduce((toplam, odev) => toplam + odev.teslimler.length, 0);
  const beklenen = ders.odevler.length * (ogrenci ? 1 : ders.ogrenciler.length);
  return (
    <li>
      <div className={`durum-ad renk-${dersRengi(ders.id)}`}>
        <Link href={`/dersler/${ders.id}`}>{ders.ad}</Link>
        <span>{ogrenci ? adSoyad(ders.ogretmen) : `${ders.ogrenciler.length} öğrenci`}</span>
      </div>
      <div className="durum-cizgi">
        <span>Slaytlar: {ders.haftalar.length} / 14 hafta</span>
        <DonemCizgisi haftalar={ders.haftalar} />
      </div>
      <OranCubugu deger={teslim} toplam={beklenen} etiket={`Teslimler: ${teslim} / ${Math.max(beklenen, teslim)}`} />
    </li>
  );
}
