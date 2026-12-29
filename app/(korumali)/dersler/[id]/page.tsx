import { notFound } from 'next/navigation';
import {
  dersGuncelle, derseKaydol, kayitSil, odevEkle, ogrenciKaydet, ogretmenAta, puanVer,
} from '@/app/eylemler';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { OgretmenSecimi } from '@/bilesenler/OgretmenSecimi';
import { Slaytlar } from '@/bilesenler/Slaytlar';
import { TeslimFormu } from '@/bilesenler/TeslimFormu';
import { TeslimIcerigi } from '@/bilesenler/TeslimIcerigi';
import { oturumGerekli } from '@/lib/oturum';
import {
  DERS_SUTUNLARI, ODEV_SUTUNLARI, TESLIM_SUTUNLARI, adSoyad, dersRengi, tarihYaz,
  type Ders, type Kisi, type Kullanici, type Odev, type Teslim,
} from '@/lib/tipler';

export default async function DersSayfasi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, kullanici } = await oturumGerekli();

  const { data: ders } = await supabase
    .from('dersler')
    .select(DERS_SUTUNLARI)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<Ders, { merge: false }>();
  if (!ders) notFound();

  const baslik = (
    <div className={`ders-basligi renk-${dersRengi(ders.id)}`}>
      <h1>{ders.ad}</h1>
      <p>Öğretmen: {adSoyad(ders.ogretmen)}</p>
      <p className="metin">{ders.aciklama}</p>
    </div>
  );

  if (kullanici.rol === 'ogrenci') {
    return <>{baslik}<OgrenciBolumu dersId={ders.id} ogrenciId={kullanici.id} /></>;
  }
  if (kullanici.rol === 'yonetici' || ders.ogretmen_id === kullanici.id) {
    return <>{baslik}<YetkiliBolumu ders={ders} yonetici={kullanici.rol === 'yonetici'} /></>;
  }
  return baslik;
}

async function OgrenciBolumu({ dersId, ogrenciId }: { dersId: number; ogrenciId: string }) {
  const { supabase } = await oturumGerekli();
  const { data: kayit, error: kayitHatasi } = await supabase
    .from('kayitlar')
    .select('ders_id')
    .eq('ders_id', dersId)
    .eq('ogrenci_id', ogrenciId)
    .maybeSingle();
  if (kayitHatasi) throw new Error(kayitHatasi.message);

  if (!kayit) {
    return (
      <>
        <p>Bu derse kayıtlı değilsiniz.</p>
        <IslemFormu eylem={derseKaydol} dugme="Derse kaydol">
          <input type="hidden" name="ders_id" value={dersId} />
        </IslemFormu>
      </>
    );
  }

  const { data, error } = await supabase
    .from('odevler')
    .select(`${ODEV_SUTUNLARI}, teslimler!teslimler_odev_fk(${TESLIM_SUTUNLARI})`)
    .eq('ders_id', dersId)
    .order('son_teslim')
    .overrideTypes<(Odev & { teslimler: Teslim[] })[], { merge: false }>();
  if (error) throw new Error(error.message);

  return (
    <>
      <Slaytlar dersId={dersId} />
      <section>
        <h2>Ödevler</h2>
        {data.length === 0 && <p>Bu derste ödev yok.</p>}
        {data.map((odev) => {
          const teslim = odev.teslimler[0];
          return (
            <article key={odev.id}>
              <OdevBilgisi odev={odev} />
              {teslim ? (
                <>
                  <h4>Tesliminiz</h4>
                  <TeslimIcerigi teslim={teslim} />
                  <p>Teslim tarihi: {tarihYaz(teslim.teslim_tarihi)}</p>
                  <p>Puan: {teslim.puan ?? 'Puanlanmadı'}</p>
                </>
              ) : (
                <TeslimFormu odevId={odev.id} ogrenciId={ogrenciId} />
              )}
            </article>
          );
        })}
      </section>
    </>
  );
}

async function YetkiliBolumu({ ders, yonetici }: { ders: Ders; yonetici: boolean }) {
  const { supabase } = await oturumGerekli();

  const [kayitlar, odevler, adlar, ogrenciler] = await Promise.all([
    supabase.from('kayitlar')
      .select('ogrenci_id, ogrenci:kullanicilar!kayitlar_ogrenci_fk(ad, soyad)')
      .eq('ders_id', ders.id)
      .order('ogrenci_id')
      .overrideTypes<{ ogrenci_id: string; ogrenci: Kisi | null }[], { merge: false }>(),
    supabase.from('odevler')
      .select(`${ODEV_SUTUNLARI}, teslimler!teslimler_odev_fk(${TESLIM_SUTUNLARI})`)
      .eq('ders_id', ders.id)
      .order('son_teslim')
      .overrideTypes<(Odev & { teslimler: Teslim[] })[], { merge: false }>(),
    supabase.rpc('teslim_ogrencileri', { p_ders_id: ders.id }),
    // Yönetici kayıt formunda bütün öğrencileri görür.
    supabase.from('kullanicilar')
      .select('id, ad, soyad, rol')
      .eq('rol', 'ogrenci')
      .order('ad')
      .overrideTypes<Kullanici[], { merge: false }>(),
  ]);
  for (const { error } of [kayitlar, odevler, adlar, ogrenciler]) {
    if (error) throw new Error(error.message);
  }
  const teslimEden = new Map(
    (adlar.data as (Kisi & { teslim_id: number })[]).map((satir) => [satir.teslim_id, adSoyad(satir)]),
  );
  // Öğretmen yalnızca öğrenci rolündeki kayıtlı kullanıcıların adını görebilir.
  const kayitliOgrenciler = kayitlar.data!.filter((kayit) => kayit.ogrenci);

  return (
    <>
      {yonetici ? (
        <section>
          <h2>Dersin öğretmenini değiştir</h2>
          <IslemFormu eylem={ogretmenAta} dugme="Öğretmeni ata">
            <input type="hidden" name="ders_id" value={ders.id} />
            <OgretmenSecimi secili={ders.ogretmen_id} />
          </IslemFormu>
        </section>
      ) : (
        <section>
          <h2>Ders bilgilerini güncelle</h2>
          <IslemFormu eylem={dersGuncelle} dugme="Güncelle">
            <input type="hidden" name="ders_id" value={ders.id} />
            <label>
              Ders adı
              <input name="ad" defaultValue={ders.ad} required />
            </label>
            <label>
              Açıklama
              <textarea name="aciklama" rows={3} defaultValue={ders.aciklama} />
            </label>
          </IslemFormu>
        </section>
      )}

      <Slaytlar dersId={ders.id} yukleyebilir={!yonetici} />

      <section>
        <h2>Kayıtlı öğrenciler</h2>
        {kayitliOgrenciler.length === 0 && <p>Bu derse kayıtlı öğrenci yok.</p>}
        <ul className="ogrenci-listesi">
          {kayitliOgrenciler.map((kayit) => (
            <li key={kayit.ogrenci_id}>
              {adSoyad(kayit.ogrenci)}
              {yonetici && (
                <IslemFormu eylem={kayitSil} dugme="Kaydı sil">
                  <input type="hidden" name="ders_id" value={ders.id} />
                  <input type="hidden" name="ogrenci_id" value={kayit.ogrenci_id} />
                </IslemFormu>
              )}
            </li>
          ))}
        </ul>
        {yonetici && (
          <>
            <h3>Öğrenciyi derse kaydet</h3>
            <IslemFormu eylem={ogrenciKaydet} dugme="Kaydet" temizle>
              <input type="hidden" name="ders_id" value={ders.id} />
              <label>
                Öğrenci
                <select name="ogrenci_id" defaultValue="" required>
                  <option value="" disabled>Seçin</option>
                  {ogrenciler.data!.map((ogrenci) => (
                    <option key={ogrenci.id} value={ogrenci.id}>{adSoyad(ogrenci)}</option>
                  ))}
                </select>
              </label>
            </IslemFormu>
          </>
        )}
      </section>

      {!yonetici && (
        <section>
          <h2>Ödev ekle</h2>
          <IslemFormu eylem={odevEkle} dugme="Ödev ekle" temizle>
            <input type="hidden" name="ders_id" value={ders.id} />
            <label>
              Başlık
              <input name="baslik" required />
            </label>
            <label>
              Açıklama
              <textarea name="aciklama" rows={3} />
            </label>
            <label>
              Son teslim tarihi
              <input type="datetime-local" name="son_teslim" required />
            </label>
          </IslemFormu>
        </section>
      )}

      <section>
        <h2>Ödevler ve teslimler</h2>
        {odevler.data!.length === 0 && <p>Bu derste ödev yok.</p>}
        {odevler.data!.map((odev) => (
          <article key={odev.id}>
            <OdevBilgisi odev={odev} />
            {odev.teslimler.length === 0 ? (
              <p>Henüz teslim yok.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Öğrenci</th><th>Teslim</th><th>Teslim tarihi</th><th>Puan</th></tr>
                </thead>
                <tbody>
                  {[...odev.teslimler].sort((a, b) => a.id - b.id).map((teslim) => (
                    <tr key={teslim.id}>
                      <td>{teslimEden.get(teslim.id) ?? '-'}</td>
                      <td><TeslimIcerigi teslim={teslim} /></td>
                      <td>{tarihYaz(teslim.teslim_tarihi)}</td>
                      <td>
                        {yonetici ? (
                          teslim.puan ?? 'Puanlanmadı'
                        ) : (
                          <IslemFormu eylem={puanVer} dugme="Puan ver" className="satir">
                            <input type="hidden" name="teslim_id" value={teslim.id} />
                            <input
                              type="number" name="puan" min={0} max={100} step="0.01" required
                              defaultValue={teslim.puan ?? ''} aria-label="Puan (0-100)"
                            />
                          </IslemFormu>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

function OdevBilgisi({ odev }: { odev: Odev }) {
  return (
    <>
      <h3>{odev.baslik}</h3>
      <p>Son teslim: {tarihYaz(odev.son_teslim)}</p>
      <p className="metin">{odev.aciklama}</p>
    </>
  );
}
