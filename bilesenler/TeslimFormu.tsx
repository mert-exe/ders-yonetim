'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { tarayiciIstemcisi } from '@/lib/supabase/tarayici';

const IKINCI_TESLIM = 'Teslim reddedildi: Bu ödeve zaten teslim yaptınız.';

// Storage yalnızca sınırlı karakterlere izin verdiği için dosya adını sadeleştirir.
function guvenliAd(ad: string) {
  return ad
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9._-]+/g, (parca) => (/^\p{M}+$/u.test(parca) ? '' : '_'))
    .slice(-100);
}

export function TeslimFormu({ odevId, ogrenciId }: { odevId: number; ogrenciId: string }) {
  const router = useRouter();
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);

  async function teslimEt(form: FormData): Promise<string> {
    const supabase = tarayiciIstemcisi();
    const icerik = String(form.get('icerik') ?? '').trim();
    if (!icerik) return 'Teslim için bir metin veya bağlantı girin.';

    const { data: onceki, error: sorguHatasi } = await supabase
      .from('teslimler')
      .select('id')
      .eq('odev_id', odevId)
      .maybeSingle();
    if (sorguHatasi) return 'Teslim yapılamadı. Lütfen tekrar deneyin.';
    if (onceki) return IKINCI_TESLIM;

    let dosyaYolu: string | null = null;
    const dosya = form.get('dosya');
    if (dosya instanceof File && dosya.name) {
      dosyaYolu = `${ogrenciId}/${odevId}/${crypto.randomUUID()}-${guvenliAd(dosya.name)}`;
      const { error } = await supabase.storage.from('teslim-dosyalari').upload(dosyaYolu, dosya);
      if (error) return 'Dosya yüklenemedi, teslim yapılmadı. Dosyayı kontrol edip tekrar deneyin.';
    }

    const { error } = await supabase
      .from('teslimler')
      .insert({ odev_id: odevId, ogrenci_id: ogrenciId, icerik, dosya_yolu: dosyaYolu });
    if (error?.code === '23505') return IKINCI_TESLIM;
    if (error?.code === '42501') return 'Bu ödeve teslim yapma yetkiniz yok.';
    if (error) return 'Teslim yapılamadı. Lütfen tekrar deneyin.';
    return '';
  }

  async function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    const form = new FormData(olay.currentTarget);
    setBekliyor(true);
    setHata('');
    try {
      const sonuc = await teslimEt(form);
      setHata(sonuc);
      if (!sonuc) router.refresh();
    } catch {
      setHata('Teslim yapılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <form onSubmit={gonder}>
      <label>
        Metin veya bağlantı
        <textarea name="icerik" rows={3} required />
      </label>
      <label>
        Dosya (isteğe bağlı)
        <input type="file" name="dosya" />
      </label>
      <button disabled={bekliyor}>{bekliyor ? 'Bekleyin...' : 'Teslim et'}</button>
      {hata && <p className="hata" role="alert">{hata}</p>}
    </form>
  );
}
