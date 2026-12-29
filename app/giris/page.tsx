import Link from 'next/link';
import { redirect } from 'next/navigation';
import { girisYap } from '@/app/eylemler';
import { GirisDuzeni } from '@/bilesenler/GirisDuzeni';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { oturumdakiKullanici } from '@/lib/oturum';

export default async function GirisSayfasi() {
  if (await oturumdakiKullanici()) redirect('/dersler');
  return (
    <GirisDuzeni>
      <h1>Giriş</h1>
      <IslemFormu eylem={girisYap} dugme="Giriş yap">
        <label>
          E-posta
          <input type="email" name="eposta" autoComplete="email" required />
        </label>
        <label>
          Şifre
          <input type="password" name="sifre" autoComplete="current-password" required />
        </label>
      </IslemFormu>
      <p>Hesabınız yok mu? <Link href="/hesap-ac">Hesap açın</Link></p>
    </GirisDuzeni>
  );
}
