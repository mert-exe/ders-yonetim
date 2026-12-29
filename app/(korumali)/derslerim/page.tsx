import Link from 'next/link';
import { DersKarti } from '@/bilesenler/DersKarti';
import { rolGerekli } from '@/lib/oturum';
import { dersOzetleri } from '@/lib/ozet';

// Öğrencinin kayıtlı olduğu veya öğretmenin verdiği dersler.
export default async function DerslerimSayfasi() {
  const { kullanici } = await rolGerekli('ogrenci', 'ogretmen');
  const ogrenci = kullanici.rol === 'ogrenci';
  const dersler = (await dersOzetleri()).filter((ders) =>
    ogrenci ? ders.ogrenciler.includes(kullanici.id) : ders.ogretmen_id === kullanici.id,
  );

  return (
    <>
      <div className="sayfa-basligi">
        <h1>{ogrenci ? 'Kayıtlı olduğum dersler' : 'Verdiğim dersler'}</h1>
      </div>
      {dersler.length === 0 ? (
        <p>
          {ogrenci ? 'Kayıtlı olduğunuz ders yok. ' : 'Verdiğiniz ders yok. '}
          <Link href="/dersler">Dersler sayfasını açın</Link>
        </p>
      ) : (
        <ul className="ders-izgara">
          {dersler.map((ders) => <DersKarti key={ders.id} ders={ders} ayrintili />)}
        </ul>
      )}
    </>
  );
}
