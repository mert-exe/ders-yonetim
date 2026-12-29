import { cache } from 'react';
import { redirect } from 'next/navigation';
import { sunucuIstemcisi } from '@/lib/supabase/sunucu';
import type { Kullanici, Rol } from '@/lib/tipler';

// Oturumdaki kullanıcının profilini döndürür; oturum yoksa null.
export const oturumdakiKullanici = cache(async (): Promise<Kullanici | null> => {
  const supabase = await sunucuIstemcisi();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profil, error } = await supabase
    .from('kullanicilar')
    .select('id, ad, soyad, rol')
    .eq('id', data.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return profil as Kullanici | null;
});

export async function oturumGerekli() {
  const kullanici = await oturumdakiKullanici();
  if (!kullanici) redirect('/giris');
  return { kullanici, supabase: await sunucuIstemcisi() };
}

// Sayfayı yalnızca belirtilen rollere açar.
export async function rolGerekli(...roller: Rol[]) {
  const oturum = await oturumGerekli();
  if (!roller.includes(oturum.kullanici.rol)) redirect('/dersler');
  return oturum;
}
