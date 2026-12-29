import { NextResponse } from 'next/server';
import { sunucuIstemcisi } from '@/lib/supabase/sunucu';

// Kayda bağlı dosyayı açar. Hem satır hem de dosya için RLS geçerlidir;
// yetkili kullanıcıya bir dakika geçerli bir bağlantı üretilir.
export async function dosyaAc(tablo: 'teslimler' | 'slaytlar', bucket: string, id: string) {
  const supabase = await sunucuIstemcisi();

  const { data: kayit } = await supabase
    .from(tablo)
    .select('dosya_yolu')
    .eq('id', id)
    .maybeSingle();
  if (!kayit?.dosya_yolu) return new NextResponse('Dosya bulunamadı.', { status: 404 });

  const { data } = await supabase.storage.from(bucket).createSignedUrl(kayit.dosya_yolu, 60);
  if (!data) return new NextResponse('Dosya bulunamadı.', { status: 404 });

  return NextResponse.redirect(data.signedUrl);
}
