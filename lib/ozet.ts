import { oturumGerekli } from '@/lib/oturum';
import {
  DERS_SUTUNLARI, ODEV_SUTUNLARI, type Ders, type Kisi, type Odev, type Slayt,
} from '@/lib/tipler';

type SlaytSatiri = Slayt & { ders_id: number };
export interface TeslimSatiri {
  id: number;
  odev_id: number;
  ogrenci_id: string;
  puan: number | null;
  teslim_tarihi: string;
  ogrenci: Kisi | null;
}
export interface DersOzeti extends Ders {
  ogrenciler: string[];
  slaytlar: SlaytSatiri[];
  haftalar: number[];
  odevler: (Odev & { teslimler: TeslimSatiri[] })[];
}

// Bütün dersleri, oturumdaki kullanıcının görebildiği ayrıntılarla döndürür.
// Hangi satırların geleceğini RLS belirler: örneğin öğrenci yalnızca kendi
// kaydını ve teslimlerini, öğretmen yalnızca kendi derslerinin ayrıntılarını alır.
export async function dersOzetleri(): Promise<DersOzeti[]> {
  const { supabase } = await oturumGerekli();
  const [dersler, kayitlar, slaytlar, odevler, teslimler] = await Promise.all([
    supabase.from('dersler').select(DERS_SUTUNLARI).order('id')
      .overrideTypes<Ders[], { merge: false }>(),
    supabase.from('kayitlar').select('ders_id, ogrenci_id')
      .overrideTypes<{ ders_id: number; ogrenci_id: string }[], { merge: false }>(),
    supabase.from('slaytlar').select('id, ders_id, hafta, baslik').order('id')
      .overrideTypes<SlaytSatiri[], { merge: false }>(),
    supabase.from('odevler').select(ODEV_SUTUNLARI).order('son_teslim')
      .overrideTypes<Odev[], { merge: false }>(),
    supabase.from('teslimler')
      .select('id, odev_id, ogrenci_id, puan, teslim_tarihi, ogrenci:kullanicilar!teslimler_ogrenci_fk(ad, soyad)')
      .order('id')
      .overrideTypes<TeslimSatiri[], { merge: false }>(),
  ]);
  for (const { error } of [dersler, kayitlar, slaytlar, odevler, teslimler]) {
    if (error) throw new Error(error.message);
  }

  return dersler.data!.map((ders) => {
    const dersSlaytlari = slaytlar.data!.filter((slayt) => slayt.ders_id === ders.id);
    return {
      ...ders,
      ogrenciler: kayitlar.data!.filter((k) => k.ders_id === ders.id).map((k) => k.ogrenci_id),
      slaytlar: dersSlaytlari,
      haftalar: [...new Set(dersSlaytlari.map((slayt) => slayt.hafta))],
      odevler: odevler.data!
        .filter((odev) => odev.ders_id === ders.id)
        .map((odev) => ({ ...odev, teslimler: teslimler.data!.filter((t) => t.odev_id === odev.id) })),
    };
  });
}
