import Link from 'next/link';

export default function Bulunamadi() {
  return (
    <div className="bulunamadi">
      <h1>Sayfa bulunamadı</h1>
      <p>Adresi kontrol edin veya ana sayfaya dönün.</p>
      <p><Link href="/panel">Ana sayfaya dön</Link></p>
    </div>
  );
}
