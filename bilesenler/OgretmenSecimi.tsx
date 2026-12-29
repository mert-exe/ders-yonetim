import { sunucuIstemcisi } from '@/lib/supabase/sunucu';
import { adSoyad, type Kullanici } from '@/lib/tipler';

export async function OgretmenSecimi({ secili }: { secili?: string }) {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .from('kullanicilar')
    .select('id, ad, soyad, rol')
    .eq('rol', 'ogretmen')
    .order('ad')
    .overrideTypes<Kullanici[], { merge: false }>();
  if (error) throw new Error(error.message);
  return (
    <label>
      Öğretmen
      <select key={secili} name="ogretmen_id" defaultValue={secili ?? ''} required>
        <option value="" disabled>Seçin</option>
        {data.map((ogretmen) => (
          <option key={ogretmen.id} value={ogretmen.id}>{adSoyad(ogretmen)}</option>
        ))}
      </select>
    </label>
  );
}
