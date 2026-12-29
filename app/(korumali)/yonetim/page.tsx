import Link from 'next/link';
import { rolDegistir } from '@/app/eylemler';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { TeslimIcerigi } from '@/bilesenler/TeslimIcerigi';
import { rolGerekli } from '@/lib/oturum';
import {
  ODEV_SUTUNLARI, ROL_ADI, TESLIM_SUTUNLARI, adSoyad, tarihYaz,
  type Kisi, type Kullanici, type Odev, type Teslim,
} from '@/lib/tipler';

type KayitSatiri = { ders_id: number; ogrenci_id: string; ogrenci: Kisi; ders: { ad: string } };
type OdevSatiri = Odev & { ders: { ad: string } };
type TeslimSatiri = Teslim & { ogrenci: Kisi; odev: { baslik: string; ders: { ad: string } } };

export default async function YonetimSayfasi() {
  const { supabase } = await rolGerekli('yonetici');

  const [kullanicilar, kayitlar, odevler, teslimler] = await Promise.all([
    supabase.from('kullanicilar').select('id, ad, soyad, rol').order('ad').order('id')
      .overrideTypes<Kullanici[], { merge: false }>(),
    supabase.from('kayitlar')
      .select('ders_id, ogrenci_id, ogrenci:kullanicilar!kayitlar_ogrenci_fk(ad, soyad), ders:dersler!kayitlar_ders_fk(ad)')
      .order('ders_id').order('ogrenci_id')
      .overrideTypes<KayitSatiri[], { merge: false }>(),
    supabase.from('odevler')
      .select(`${ODEV_SUTUNLARI}, ders:dersler!odevler_ders_fk(ad)`)
      .order('id')
      .overrideTypes<OdevSatiri[], { merge: false }>(),
    supabase.from('teslimler')
      .select(`${TESLIM_SUTUNLARI}, ogrenci:kullanicilar!teslimler_ogrenci_fk(ad, soyad), odev:odevler!teslimler_odev_fk(baslik, ders:dersler!odevler_ders_fk(ad))`)
      .order('id')
      .overrideTypes<TeslimSatiri[], { merge: false }>(),
  ]);
  for (const { error } of [kullanicilar, kayitlar, odevler, teslimler]) {
    if (error) throw new Error(error.message);
  }

  return (
    <>
      <h1>Yönetim</h1>

      <section>
        <h2>Kullanıcılar</h2>
        <table>
          <thead><tr><th>Ad soyad</th><th>Rol</th><th>Rolü değiştir</th></tr></thead>
          <tbody>
            {kullanicilar.data!.map((k) => (
              <tr key={k.id}>
                <td>{adSoyad(k)}</td>
                <td>{ROL_ADI[k.rol]}</td>
                <td>
                  <IslemFormu eylem={rolDegistir} dugme="Değiştir" className="satir">
                    <input type="hidden" name="kullanici_id" value={k.id} />
                    <select key={k.rol} name="rol" defaultValue={k.rol} aria-label={`${adSoyad(k)} rolü`}>
                      {Object.entries(ROL_ADI).map(([deger, ad]) => (
                        <option key={deger} value={deger}>{ad}</option>
                      ))}
                    </select>
                  </IslemFormu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Ders kayıtları</h2>
        <p>Öğrenci kaydetmek veya kayıt silmek için dersin sayfasını açın.</p>
        <table>
          <thead><tr><th>Ders</th><th>Öğrenci</th></tr></thead>
          <tbody>
            {kayitlar.data!.map((k) => (
              <tr key={`${k.ders_id}-${k.ogrenci_id}`}>
                <td><Link href={`/dersler/${k.ders_id}`}>{k.ders.ad}</Link></td>
                <td>{adSoyad(k.ogrenci)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Ödevler</h2>
        <table>
          <thead><tr><th>Ders</th><th>Ödev</th><th>Açıklama</th><th>Son teslim</th></tr></thead>
          <tbody>
            {odevler.data!.map((o) => (
              <tr key={o.id}>
                <td>{o.ders.ad}</td>
                <td>{o.baslik}</td>
                <td className="metin">{o.aciklama}</td>
                <td>{tarihYaz(o.son_teslim)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Teslimler</h2>
        <table>
          <thead>
            <tr><th>Ders</th><th>Ödev</th><th>Öğrenci</th><th>Teslim</th><th>Teslim tarihi</th><th>Puan</th></tr>
          </thead>
          <tbody>
            {teslimler.data!.map((t) => (
              <tr key={t.id}>
                <td>{t.odev.ders.ad}</td>
                <td>{t.odev.baslik}</td>
                <td>{adSoyad(t.ogrenci)}</td>
                <td><TeslimIcerigi teslim={t} /></td>
                <td>{tarihYaz(t.teslim_tarihi)}</td>
                <td>{t.puan ?? 'Puanlanmadı'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
