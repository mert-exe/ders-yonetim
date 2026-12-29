import type { ReactNode } from 'react';

// Formları gerektiğinde açılan bir bölümde tutar.
export function Acilir({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <details className="acilir">
      <summary>{baslik}</summary>
      <div>{children}</div>
    </details>
  );
}
