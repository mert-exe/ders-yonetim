'use client';

import { useRouter } from 'next/navigation';
import { IslemFormu } from '@/bilesenler/IslemFormu';
import { guvenliAd } from '@/lib/dosyaAdi';
import { tarayiciIstemcisi } from '@/lib/supabase/tarayici';
import { SON_HAFTA, type Durum } from '@/lib/tipler';

export function SlaytFormu({ dersId, sonrakiHafta }: { dersId: number; sonrakiHafta: number }) {
  const router = useRouter();

  // Dosya, sunucunun boyut sınırına takılmaması için tarayıcıdan doğrudan yüklenir.
  async function slaytYukle(_: Durum, form: FormData): Promise<Durum> {
    const baslik = String(form.get('baslik') ?? '').trim();
    const dosya = form.get('dosya');
    if (!baslik) return { hata: 'Slaytın başlığını girin.' };
    if (!(dosya instanceof File) || !dosya.name) return { hata: 'Bir slayt dosyası seçin.' };

    try {
      const supabase = tarayiciIstemcisi();
      const dosyaYolu = `${dersId}/${crypto.randomUUID()}-${guvenliAd(dosya.name)}`;
      const yukleme = await supabase.storage.from('ders-slaytlari').upload(dosyaYolu, dosya);
      if (yukleme.error) return { hata: 'Slayt yüklenemedi. Dosyayı kontrol edip tekrar deneyin.' };

      const { error } = await supabase
        .from('slaytlar')
        .insert({ ders_id: dersId, hafta: Number(form.get('hafta')), baslik, dosya_yolu: dosyaYolu });
      if (error?.code === '42501') return { hata: 'Bu derse slayt yükleme yetkiniz yok.' };
      if (error?.code === '23514') return { hata: `Hafta 1 ile ${SON_HAFTA} arasında olmalıdır.` };
      if (error) return { hata: 'Slayt eklenemedi. Lütfen tekrar deneyin.' };
    } catch {
      return { hata: 'Slayt yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.' };
    }
    router.refresh();
    return { tamam: 'Slayt yüklendi.' };
  }

  return (
    <IslemFormu eylem={slaytYukle} dugme="Slayt yükle" temizle>
      <label>
        Hafta
        <select key={sonrakiHafta} name="hafta" defaultValue={sonrakiHafta}>
          {Array.from({ length: SON_HAFTA }, (_, sira) => sira + 1).map((hafta) => (
            <option key={hafta} value={hafta}>{hafta}. hafta</option>
          ))}
        </select>
      </label>
      <label>
        Başlık
        <input name="baslik" required />
      </label>
      <label>
        Slayt dosyası (PDF veya PowerPoint)
        <input type="file" name="dosya" accept=".pdf,.ppt,.pptx" required />
      </label>
    </IslemFormu>
  );
}
