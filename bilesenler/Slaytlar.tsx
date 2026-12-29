import { Acilir } from '@/bilesenler/Acilir';
import { SlaytFormu } from '@/bilesenler/SlaytFormu';
import { SON_HAFTA, dersRengi, type Slayt } from '@/lib/tipler';

// Dersin slaytlarını hafta hafta kapaklarıyla gösterir; öğretmene yükleme formunu da açar.
export function Slaytlar({ dersId, slaytlar, yukleyebilir }: {
  dersId: number;
  slaytlar: Slayt[];
  yukleyebilir?: boolean;
}) {
  const sirali = [...slaytlar].sort((a, b) => a.hafta - b.hafta || a.id - b.id);
  const sonrakiHafta = Math.min((sirali.at(-1)?.hafta ?? 0) + 1, SON_HAFTA);

  return (
    <section id="slaytlar">
      <h2>Haftalık slaytlar</h2>
      {yukleyebilir && (
        <Acilir baslik="Slayt yükle">
          <SlaytFormu dersId={dersId} sonrakiHafta={sonrakiHafta} />
        </Acilir>
      )}
      {sirali.length === 0 && <p>Bu derse henüz slayt yüklenmedi.</p>}
      <ol className="kapaklar">
        {sirali.map((slayt) => (
          <li key={slayt.id}>
            <a href={`/slaytlar/${slayt.id}`} target="_blank" rel="noopener noreferrer">
              <span className={`kapak-hafta renk-${dersRengi(dersId)}`}><b>{slayt.hafta}</b>. hafta</span>
              <span className="kapak-baslik">{slayt.baslik}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
