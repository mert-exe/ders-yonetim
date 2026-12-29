import { NextResponse } from 'next/server';
import { sunucuIstemcisi } from '@/lib/supabase/sunucu';

// Teslime eklenen dosyayı açar. Hem teslim satırı hem de dosya için RLS geçerlidir;
// yetkili kullanıcıya bir dakika geçerli bir bağlantı üretilir.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await sunucuIstemcisi();

  const { data: teslim } = await supabase
    .from('teslimler')
    .select('dosya_yolu')
    .eq('id', id)
    .maybeSingle();
  if (!teslim?.dosya_yolu) return new NextResponse('Dosya bulunamadı.', { status: 404 });

  const { data } = await supabase.storage
    .from('teslim-dosyalari')
    .createSignedUrl(teslim.dosya_yolu, 60);
  if (!data) return new NextResponse('Dosya bulunamadı.', { status: 404 });

  return NextResponse.redirect(data.signedUrl);
}
