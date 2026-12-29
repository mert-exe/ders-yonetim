import type { Teslim } from '@/lib/tipler';

// Teslimin metnini (bağlantıysa tıklanabilir) ve varsa dosyasını gösterir.
export function TeslimIcerigi({ teslim }: { teslim: Teslim }) {
  const baglanti = /^https?:\/\/\S+$/i.test(teslim.icerik);
  return (
    <>
      <div className="metin">
        {baglanti ? (
          <a href={teslim.icerik} target="_blank" rel="noopener noreferrer">{teslim.icerik}</a>
        ) : (
          teslim.icerik
        )}
      </div>
      {teslim.dosya_yolu && (
        <a href={`/dosyalar/${teslim.id}`} target="_blank" rel="noopener noreferrer">Dosyayı aç</a>
      )}
    </>
  );
}
