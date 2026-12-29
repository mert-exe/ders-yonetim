import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const HERKESE_ACIK = ['/giris', '/hesap-ac'];

// Oturumu yeniler ve oturum açmamış kullanıcıları giriş sayfasına yönlendirir.
export async function proxy(request: NextRequest) {
  let yanit = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (yeniler) => {
          yeniler.forEach(({ name, value }) => request.cookies.set(name, value));
          yanit = NextResponse.next({ request });
          yeniler.forEach(({ name, value, options }) => yanit.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getUser();

  if (!data.user && !HERKESE_ACIK.includes(request.nextUrl.pathname)) {
    const yonlendirme = NextResponse.redirect(new URL('/giris', request.url));
    yanit.cookies.getAll().forEach((cerez) => yonlendirme.cookies.set(cerez));
    return yonlendirme;
  }

  return yanit;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
