import Link from 'next/link';
import { dersAc, derseKaydol } from '@/app/eylemler';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { OgretmenSecimi } from '@/bilesenler/OgretmenSecimi';
import { oturumGerekli } from '@/lib/oturum';
import { DERS_SUTUNLARI, adSoyad, type Ders } from '@/lib/tipler';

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
      <h1>Dersler</h1>
      {data.length === 0 ? (
        <p>Henüz ders yok.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Ders</th>
              <th>Açıklama</th>
              <th>Öğretmen</th>
              {ogrenci && <th>Kayıt</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((ders) => (
              <tr key={ders.id}>
                <td><Link href={`/dersler/${ders.id}`}>{ders.ad}</Link></td>
                <td className="metin">{ders.aciklama}</td>
                <td>{adSoyad(ders.ogretmen)}</td>
                {ogrenci && (
                  <td>
                    <IslemFormu eylem={derseKaydol} dugme="Derse kaydol">
                      <input type="hidden" name="ders_id" value={ders.id} />
                    </IslemFormu>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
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
