import Link from 'next/link';
import { dersAc, derseKaydol } from '@/app/eylemler';
import { Acilir } from '@/bilesenler/Acilir';
import { DersKarti } from '@/bilesenler/DersKarti';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { OgretmenSecimi } from '@/bilesenler/OgretmenSecimi';
import { oturumGerekli } from '@/lib/oturum';
import { dersOzetleri } from '@/lib/ozet';

export default async function DerslerSayfasi() {
  const { kullanici } = await oturumGerekli();
  const dersler = await dersOzetleri();
  const ogrenci = kullanici.rol === 'ogrenci';

  return (
    <>
      <div className="sayfa-basligi">
        <h1>Dersler</h1>
        <p>Bu dönem {dersler.length} ders açık.</p>
      </div>

      {!ogrenci && (
        <Acilir baslik="Ders aç">
          <IslemFormu eylem={dersAc} dugme="Dersi aç" temizle>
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
        </Acilir>
      )}

      {dersler.length === 0 ? (
        <p>Henüz ders yok.</p>
      ) : (
        <ul className="ders-izgara">
          {dersler.map((ders) => {
            const kayitli = ogrenci && ders.ogrenciler.includes(kullanici.id);
            const veriyor = ders.ogretmen_id === kullanici.id;
            return (
              <DersKarti
                key={ders.id}
                ders={ders}
                ayrintili={kayitli || veriyor || kullanici.rol === 'yonetici'}
                etiket={kayitli ? 'Kayıtlısınız' : veriyor ? 'Sizin dersiniz' : undefined}
              >
                {ogrenci && (
                  <div className={kayitli ? 'ders-karti-dugmeler' : undefined}>
                    {kayitli && <Link className="dugme" href={`/dersler/${ders.id}`}>Derse git</Link>}
                    <IslemFormu eylem={derseKaydol} dugme="Derse kaydol">
                      <input type="hidden" name="ders_id" value={ders.id} />
                    </IslemFormu>
                  </div>
                )}
              </DersKarti>
            );
          })}
        </ul>
      )}
    </>
  );
}
