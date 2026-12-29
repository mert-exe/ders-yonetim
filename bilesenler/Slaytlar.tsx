import { SlaytFormu } from '@/bilesenler/SlaytFormu';
import { sunucuIstemcisi } from '@/lib/supabase/sunucu';
import { SON_HAFTA, dersRengi, type Slayt } from '@/lib/tipler';

// Dersin slaytlarını hafta hafta listeler; öğretmene yükleme formunu da gösterir.
export async function Slaytlar({ dersId, yukleyebilir }: { dersId: number; yukleyebilir?: boolean }) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from('slaytlar')
    .select('id, hafta, baslik')
    .eq('ders_id', dersId)
    .order('hafta')
    .order('id')
    .overrideTypes<Slayt[], { merge: false }>();
  if (error) throw new Error(error.message);

  const haftalar = [...new Set(data.map((slayt) => slayt.hafta))];
  const sonrakiHafta = Math.min((haftalar.at(-1) ?? 0) + 1, SON_HAFTA);

  return (
    <section>
      <h2>Haftalık slaytlar</h2>
      {haftalar.length === 0 && <p>Bu derse henüz slayt yüklenmedi.</p>}
      <ol className="haftalar">
        {haftalar.map((hafta) => (
          <li key={hafta}>
            <h3 className={`hafta-no renk-${dersRengi(dersId)}`}>{hafta}. hafta</h3>
            <ul className="hafta-slaytlari">
              {data.filter((slayt) => slayt.hafta === hafta).map((slayt) => (
                <li key={slayt.id}>
                  <a href={`/slaytlar/${slayt.id}`} target="_blank" rel="noopener noreferrer">
                    {slayt.baslik}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {yukleyebilir && (
        <>
          <h3>Slayt yükle</h3>
          <SlaytFormu dersId={dersId} sonrakiHafta={sonrakiHafta} />
        </>
      )}
    </section>
  );
}
