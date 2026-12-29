import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  dersGuncelle, derseKaydol, kayitSil, odevEkle, ogrenciKaydet, ogretmenAta, puanVer,
} from '@/app/eylemler';
import { Acilir } from '@/bilesenler/Acilir';
import {
  DonemCizgisi, KalanSure, OranCubugu, PuanHalkasi, Rozet, TarihKutusu,
} from '@/bilesenler/Gostergeler';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { OgretmenSecimi } from '@/bilesenler/OgretmenSecimi';
import { Slaytlar } from '@/bilesenler/Slaytlar';
import { TeslimFormu } from '@/bilesenler/TeslimFormu';
import { TeslimIcerigi } from '@/bilesenler/TeslimIcerigi';
import { oturumGerekli } from '@/lib/oturum';
import {
  DERS_SUTUNLARI, ODEV_SUTUNLARI, TESLIM_SUTUNLARI, adSoyad, basHarfler, dersRengi, tarihYaz,
  type Ders, type Kisi, type Kullanici, type Odev, type Slayt, type Teslim,
} from '@/lib/tipler';

type TeslimliOdev = Odev & { teslimler: Teslim[] };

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

  if (kullanici.rol === 'ogrenci') return <OgrenciGorunumu ders={ders} ogrenciId={kullanici.id} />;
  if (kullanici.rol === 'yonetici' || ders.ogretmen_id === kullanici.id) {
    return <YetkiliGorunumu ders={ders} yonetici={kullanici.rol === 'yonetici'} />;
  }
  return <DersBasligi ders={ders} />;
}

// Dersin slaytları ve ödevleri; hangi satırların geleceğini RLS belirler.
async function dersIcerigi(dersId: number) {
  const { supabase } = await oturumGerekli();
  const [slaytlar, odevler] = await Promise.all([
    supabase.from('slaytlar')
      .select('id, hafta, baslik')
      .eq('ders_id', dersId)
      .order('hafta')
      .overrideTypes<Slayt[], { merge: false }>(),
    supabase.from('odevler')
      .select(`${ODEV_SUTUNLARI}, teslimler!teslimler_odev_fk(${TESLIM_SUTUNLARI})`)
      .eq('ders_id', dersId)
      .order('son_teslim')
      .overrideTypes<TeslimliOdev[], { merge: false }>(),
  ]);
  for (const { error } of [slaytlar, odevler]) {
    if (error) throw new Error(error.message);
  }
  return { slaytlar: slaytlar.data!, odevler: odevler.data! };
}

function DersBasligi({ ders, slaytlar, bolumler }: {
  ders: Ders;
  slaytlar?: Slayt[];
  bolumler?: { href: string; ad: string }[];
}) {
  const haftalar = [...new Set(slaytlar?.map((slayt) => slayt.hafta))];
  return (
    <>
      <div className={`ders-basligi desen renk-${dersRengi(ders.id)}`}>
        <h1>{ders.ad}</h1>
        <p>Öğretmen: {adSoyad(ders.ogretmen)}</p>
        <p className="metin">{ders.aciklama}</p>
        {slaytlar && (
          <div className="ders-donemi">
            <DonemCizgisi haftalar={haftalar} />
            <span>Dönemin {haftalar.length} / 14 haftası yüklendi</span>
          </div>
        )}
      </div>
      {bolumler && (
        <nav className="bolumler" aria-label="Ders bölümleri">
          {bolumler.map(({ href, ad }) => <a key={href} href={href}>{ad}</a>)}
        </nav>
      )}
    </>
  );
}

async function OgrenciGorunumu({ ders, ogrenciId }: { ders: Ders; ogrenciId: string }) {
  const { supabase } = await oturumGerekli();
  const { data: kayit, error } = await supabase
    .from('kayitlar')
    .select('ders_id')
    .eq('ders_id', ders.id)
    .eq('ogrenci_id', ogrenciId)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (!kayit) {
    return (
      <>
        <DersBasligi ders={ders} />
        <div className="kayit-daveti">
          <h2>Bu derse kayıtlı değilsiniz</h2>
          <p>Slaytları ve ödevleri görmek için derse kaydolun.</p>
          <IslemFormu eylem={derseKaydol} dugme="Derse kaydol">
            <input type="hidden" name="ders_id" value={ders.id} />
          </IslemFormu>
        </div>
      </>
    );
  }

  const { slaytlar, odevler } = await dersIcerigi(ders.id);
  return (
    <>
      <DersBasligi
        ders={ders}
        slaytlar={slaytlar}
        bolumler={[
          { href: '#slaytlar', ad: `Slaytlar (${slaytlar.length})` },
          { href: '#odevler', ad: `Ödevler (${odevler.length})` },
        ]}
      />
      <Slaytlar dersId={ders.id} slaytlar={slaytlar} />
      <section id="odevler">
        <h2>Ödevler</h2>
        {odevler.length === 0 && <p>Bu derste ödev yok.</p>}
        {odevler.map((odev) => {
          const teslim = odev.teslimler[0];
          return (
            <OdevKarti
              key={odev.id}
              odev={odev}
              renk={dersRengi(ders.id)}
              durum={teslim ? <Rozet tur="tamam">Teslim edildi</Rozet> : <KalanSure tarih={odev.son_teslim} />}
            >
              {teslim ? (
                <div className="teslim-ozeti">
                  <div>
                    <h4>Tesliminiz</h4>
                    <TeslimIcerigi teslim={teslim} />
                    <p>Teslim tarihi: {tarihYaz(teslim.teslim_tarihi)}</p>
                  </div>
                  <PuanHalkasi puan={teslim.puan} />
                </div>
              ) : (
                <Acilir baslik="Teslim yap">
                  <TeslimFormu odevId={odev.id} ogrenciId={ogrenciId} />
                </Acilir>
              )}
            </OdevKarti>
          );
        })}
      </section>
    </>
  );
}

async function YetkiliGorunumu({ ders, yonetici }: { ders: Ders; yonetici: boolean }) {
  const { supabase } = await oturumGerekli();

  const [{ slaytlar, odevler }, kayitlar, adlar, ogrenciler] = await Promise.all([
    dersIcerigi(ders.id),
    supabase.from('kayitlar')
      .select('ogrenci_id, ogrenci:kullanicilar!kayitlar_ogrenci_fk(ad, soyad)')
      .eq('ders_id', ders.id)
      .order('ogrenci_id')
      .overrideTypes<{ ogrenci_id: string; ogrenci: Kisi | null }[], { merge: false }>(),
    supabase.rpc('teslim_ogrencileri', { p_ders_id: ders.id }),
    // Yönetici kayıt formunda bütün öğrencileri görür.
    supabase.from('kullanicilar')
      .select('id, ad, soyad, rol')
      .eq('rol', 'ogrenci')
      .order('ad')
      .overrideTypes<Kullanici[], { merge: false }>(),
  ]);
  for (const { error } of [kayitlar, adlar, ogrenciler]) {
    if (error) throw new Error(error.message);
  }
  const teslimEden = new Map(
    (adlar.data as (Kisi & { teslim_id: number })[]).map((satir) => [satir.teslim_id, adSoyad(satir)]),
  );
  // Öğretmen yalnızca öğrenci rolündeki kayıtlı kullanıcıların adını görebilir.
  const kayitliOgrenciler = kayitlar.data!.flatMap(({ ogrenci_id, ogrenci }) =>
    ogrenci ? [{ ogrenci_id, ogrenci }] : [],
  );

  return (
    <>
      <DersBasligi
        ders={ders}
        slaytlar={slaytlar}
        bolumler={[
          { href: '#slaytlar', ad: `Slaytlar (${slaytlar.length})` },
          { href: '#odevler', ad: `Ödevler (${odevler.length})` },
          { href: '#ogrenciler', ad: `Öğrenciler (${kayitliOgrenciler.length})` },
        ]}
      />

      {yonetici ? (
        <Acilir baslik="Dersin öğretmenini değiştir">
          <IslemFormu eylem={ogretmenAta} dugme="Öğretmeni ata">
            <input type="hidden" name="ders_id" value={ders.id} />
            <OgretmenSecimi secili={ders.ogretmen_id} />
          </IslemFormu>
        </Acilir>
      ) : (
        <Acilir baslik="Ders bilgilerini güncelle">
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
        </Acilir>
      )}

      <Slaytlar dersId={ders.id} slaytlar={slaytlar} yukleyebilir={!yonetici} />

      <section id="odevler">
        <h2>Ödevler ve teslimler</h2>
        {!yonetici && (
          <Acilir baslik="Ödev ekle">
            <IslemFormu eylem={odevEkle} dugme="Ödevi ekle" temizle>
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
          </Acilir>
        )}
        {odevler.length === 0 && <p>Bu derste ödev yok.</p>}
        {odevler.map((odev) => (
          <OdevKarti
            key={odev.id}
            odev={odev}
            renk={dersRengi(ders.id)}
            durum={<KalanSure tarih={odev.son_teslim} />}
          >
            {odev.teslimler.length === 0 ? (
              <p>Henüz teslim yok.</p>
            ) : (
              <>
                <OranCubugu
                  deger={odev.teslimler.length}
                  toplam={Math.max(kayitliOgrenciler.length, odev.teslimler.length)}
                  etiket={`${odev.teslimler.length} teslim, ${odev.teslimler.filter((t) => t.puan !== null).length} tanesi puanlandı`}
                />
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
                            <PuanHalkasi puan={teslim.puan} />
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
              </>
            )}
          </OdevKarti>
        ))}
      </section>

      <section id="ogrenciler">
        <h2>Kayıtlı öğrenciler</h2>
        {yonetici && (
          <Acilir baslik="Öğrenciyi derse kaydet">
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
          </Acilir>
        )}
        {kayitliOgrenciler.length === 0 && <p>Bu derse kayıtlı öğrenci yok.</p>}
        <ul className="ogrenci-listesi">
          {kayitliOgrenciler.map(({ ogrenci_id, ogrenci }) => (
            <li key={ogrenci_id}>
              <span className={`kisi-isareti renk-${dersRengi(ders.id)}`} aria-hidden="true">{basHarfler(ogrenci)}</span>
              <span>{adSoyad(ogrenci)}</span>
              {yonetici && (
                <IslemFormu eylem={kayitSil} dugme="Kaydı sil">
                  <input type="hidden" name="ders_id" value={ders.id} />
                  <input type="hidden" name="ogrenci_id" value={ogrenci_id} />
                </IslemFormu>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function OdevKarti({ odev, renk, durum, children }: {
  odev: Odev;
  renk: number;
  durum: ReactNode;
  children: ReactNode;
}) {
  return (
    <article id={`odev-${odev.id}`}>
      <div className="odev-ust">
        <TarihKutusu tarih={odev.son_teslim} renk={renk} />
        <div>
          <h3>{odev.baslik}</h3>
          <p>Son teslim: {tarihYaz(odev.son_teslim)}</p>
        </div>
        {durum}
      </div>
      <p className="metin">{odev.aciklama}</p>
      {children}
    </article>
  );
}
