import { PuanHalkasi } from '@/bilesenler/Gostergeler';
import { TeslimIcerigi } from '@/bilesenler/TeslimIcerigi';
import { rolGerekli } from '@/lib/oturum';
import { TESLIM_SUTUNLARI, dersRengi, tarihYaz, type Teslim } from '@/lib/tipler';

type TeslimSatiri = Teslim & { odev: { baslik: string; ders: { id: number; ad: string } } };

export default async function TeslimlerimSayfasi() {
  const { supabase, kullanici } = await rolGerekli('ogrenci');
  const { data, error } = await supabase
    .from('teslimler')
    .select(
      `${TESLIM_SUTUNLARI}, odev:odevler!teslimler_odev_fk(baslik, ders:dersler!odevler_ders_fk(id, ad))`,
    )
    .eq('ogrenci_id', kullanici.id)
    .order('id')
    .overrideTypes<TeslimSatiri[], { merge: false }>();
  if (error) throw new Error(error.message);

  return (
    <>
      <div className="sayfa-basligi">
        <h1>Teslimlerim ve puanlarım</h1>
      </div>
      {data.length === 0 ? (
        <p>Henüz teslim yapmadınız.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Ders</th><th>Ödev</th><th>Teslim</th><th>Teslim tarihi</th><th>Puan</th></tr>
          </thead>
          <tbody>
            {data.map((teslim) => (
              <tr key={teslim.id}>
                <td><span className={`ders-etiketi renk-${dersRengi(teslim.odev.ders.id)}`}>{teslim.odev.ders.ad}</span></td>
                <td>{teslim.odev.baslik}</td>
                <td><TeslimIcerigi teslim={teslim} /></td>
                <td>{tarihYaz(teslim.teslim_tarihi)}</td>
                <td><PuanHalkasi puan={teslim.puan} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
