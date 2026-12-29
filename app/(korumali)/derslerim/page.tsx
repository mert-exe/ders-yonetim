import Link from 'next/link';
import { rolGerekli } from '@/lib/oturum';
import { DERS_SUTUNLARI, adSoyad, dersRengi, type Ders } from '@/lib/tipler';

// Öğrencinin kayıtlı olduğu veya öğretmenin verdiği dersler.
export default async function DerslerimSayfasi() {
  const { supabase, kullanici } = await rolGerekli('ogrenci', 'ogretmen');
  const ogrenci = kullanici.rol === 'ogrenci';

  let dersler: Ders[];
  if (ogrenci) {
    const { data, error } = await supabase
      .from('kayitlar')
      .select(`ders:dersler!kayitlar_ders_fk(${DERS_SUTUNLARI})`)
      .eq('ogrenci_id', kullanici.id)
      .order('ders_id')
      .overrideTypes<{ ders: Ders }[], { merge: false }>();
    if (error) throw new Error(error.message);
    dersler = data.map((kayit) => kayit.ders);
  } else {
    const { data, error } = await supabase
      .from('dersler')
      .select(DERS_SUTUNLARI)
      .eq('ogretmen_id', kullanici.id)
      .order('id')
      .overrideTypes<Ders[], { merge: false }>();
    if (error) throw new Error(error.message);
    dersler = data;
  }

  return (
    <>
      <h1>{ogrenci ? 'Kayıtlı olduğum dersler' : 'Verdiğim dersler'}</h1>
      {dersler.length === 0 ? (
        <p>{ogrenci ? 'Kayıtlı olduğunuz ders yok.' : 'Verdiğiniz ders yok.'}</p>
      ) : (
        <ul className="ders-izgara">
          {dersler.map((ders) => (
            <li key={ders.id} className={`ders-karti renk-${dersRengi(ders.id)}`}>
              <h2><Link href={`/dersler/${ders.id}`}>{ders.ad}</Link></h2>
              <p>{adSoyad(ders.ogretmen)}</p>
              {ders.aciklama && <p className="metin">{ders.aciklama}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
