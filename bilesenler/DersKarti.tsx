import Link from 'next/link';
import type { ReactNode } from 'react';
import { DonemCizgisi, Rozet } from '@/bilesenler/Gostergeler';
import type { DersOzeti } from '@/lib/ozet';
import { adSoyad, dersRengi } from '@/lib/tipler';

// ayrintili: kullanıcı dersin slayt ve ödevlerini görebiliyorsa sayıları da gösterir.
export function DersKarti({ ders, ayrintili, etiket, children }: {
  ders: DersOzeti;
  ayrintili: boolean;
  etiket?: string;
  children?: ReactNode;
}) {
  return (
    <li className={`ders-karti desen renk-${dersRengi(ders.id)}`}>
      {etiket && <Rozet tur="tamam">{etiket}</Rozet>}
      <h2><Link href={`/dersler/${ders.id}`}>{ders.ad}</Link></h2>
      <p>{adSoyad(ders.ogretmen)}</p>
      {ders.aciklama && <p className="metin">{ders.aciklama}</p>}
      <div className="ders-karti-alt">
        {ayrintili && (
          <>
            <DonemCizgisi haftalar={ders.haftalar} />
            <p>{ders.haftalar.length} haftanın slaytı, {ders.odevler.length} ödev</p>
          </>
        )}
        {children}
      </div>
    </li>
  );
}
