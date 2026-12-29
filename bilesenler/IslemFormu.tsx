'use client';

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from 'react';
import type { Durum } from '@/lib/tipler';

interface Ozellikler {
  eylem: (durum: Durum, form: FormData) => Promise<Durum>;
  dugme: string;
  children?: ReactNode;
  className?: string;
  // Başarılı işlemden sonra alanları boşaltır.
  temizle?: boolean;
}

// Sunucu eylemini çalıştırır ve sonucunu (başarı veya ret nedeni) gösterir.
export function IslemFormu({ eylem, dugme, children, className, temizle }: Ozellikler) {
  const [durum, gonder, bekliyor] = useActionState(eylem, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (temizle && durum.tamam) form.current?.reset();
  }, [durum, temizle]);

  return (
    <form
      ref={form}
      action={gonder}
      className={className}
      onSubmit={(olay) => {
        // Hata durumunda girilen bilgilerin silinmemesi için.
        olay.preventDefault();
        const veri = new FormData(olay.currentTarget);
        startTransition(() => gonder(veri));
      }}
    >
      {children}
      <button disabled={bekliyor}>{bekliyor ? 'Bekleyin...' : dugme}</button>
      {durum.hata && <p className="hata" role="alert">{durum.hata}</p>}
      {durum.tamam && <p className="tamam" role="status">{durum.tamam}</p>}
    </form>
  );
}
