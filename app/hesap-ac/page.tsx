import Link from 'next/link';
import { redirect } from 'next/navigation';
import { hesapAc } from '@/app/eylemler';
import { GirisDuzeni } from '@/bilesenler/GirisDuzeni';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { oturumdakiKullanici } from '@/lib/oturum';

export default async function HesapAcSayfasi() {
  if (await oturumdakiKullanici()) redirect('/dersler');
  return (
    <GirisDuzeni>
      <h1>Hesap aç</h1>
      <IslemFormu eylem={hesapAc} dugme="Hesap aç">
        <label>
          Ad
          <input name="ad" autoComplete="given-name" required />
        </label>
        <label>
          Soyad
          <input name="soyad" autoComplete="family-name" required />
        </label>
        <label>
          E-posta
          <input type="email" name="eposta" autoComplete="email" required />
        </label>
        <label>
          Şifre (en az 6 karakter)
          <input type="password" name="sifre" autoComplete="new-password" minLength={6} required />
        </label>
      </IslemFormu>
      <p>Hesabınız var mı? <Link href="/giris">Giriş yapın</Link></p>
    </GirisDuzeni>
  );
}
