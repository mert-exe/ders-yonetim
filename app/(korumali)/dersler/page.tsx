import Link from 'next/link';
import { dersAc, derseKaydol } from '@/app/eylemler';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { OgretmenSecimi } from '@/bilesenler/OgretmenSecimi';
import { ProgramPanosu } from '@/bilesenler/ProgramPanosu';
import { oturumGerekli } from '@/lib/oturum';
import { DERS_SUTUNLARI, adSoyad, dersRengi, type Ders } from '@/lib/tipler';

export default async function DerslerSayfasi() {
  const { supabase, kullanici } = await oturumGerekli();
  const { data, error } = await supabase
    .from('dersler')
    .select(DERS_SUTUNLARI)
    .order('id')
    .overrideTypes<Ders[], { merge: false }>();
  if (error) throw new Error(error.message);
  const ogrenci = kullanici.rol === 'ogrenci';

  return (
    <>
      <div className="karsilama">
        <h1>Dersler</h1>
        <ProgramPanosu dersler={data.map((ders) => ({ ad: ders.ad, renk: dersRengi(ders.id) }))} />
      </div>
      {data.length === 0 ? (
        <p>Henüz ders yok.</p>
      ) : (
        <ul className="ders-izgara">
          {data.map((ders) => (
            <li key={ders.id} className={`ders-karti renk-${dersRengi(ders.id)}`}>
              <h2><Link href={`/dersler/${ders.id}`}>{ders.ad}</Link></h2>
              <p>{adSoyad(ders.ogretmen)}</p>
              {ders.aciklama && <p className="metin">{ders.aciklama}</p>}
              {ogrenci && (
                <IslemFormu eylem={derseKaydol} dugme="Derse kaydol">
                  <input type="hidden" name="ders_id" value={ders.id} />
                </IslemFormu>
              )}
            </li>
          ))}
        </ul>
      )}

      {!ogrenci && (
        <section>
          <h2>Ders aç</h2>
          <IslemFormu eylem={dersAc} dugme="Ders aç" temizle>
            <label>
              Ders adı
              <input name="ad" required />
            </label>
            <label>
              Açıklama
              <textarea name="aciklama" rows={3} />
            </label>
            {kullanici.rol === 'yonetici' && <OgretmenSecimi />}
          </IslemFormu>
        </section>
      )}
    </>
  );
}
