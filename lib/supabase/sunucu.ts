import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function sunucuIstemcisi() {
  const cerezler = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cerezler.getAll(),
        setAll: (yeniler) => {
          try {
            yeniler.forEach(({ name, value, options }) => cerezler.set(name, value, options));
          } catch {
            // Sunucu bileşenleri çerez yazamaz; oturumu proxy.ts yeniler.
          }
        },
      },
    },
  );
}
