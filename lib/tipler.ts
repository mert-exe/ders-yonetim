export type Rol = 'ogrenci' | 'ogretmen' | 'yonetici';

export const ROL_ADI: Record<Rol, string> = {
  ogrenci: 'Öğrenci',
  ogretmen: 'Öğretmen',
  yonetici: 'Yönetici',
};

export interface Kisi {
  ad: string;
  soyad: string;
}

export interface Kullanici extends Kisi {
  id: string;
  rol: Rol;
}

export interface Ders {
  id: number;
  ad: string;
  aciklama: string;
  ogretmen_id: string;
  ogretmen: Kisi | null;
}

export interface Odev {
  id: number;
  ders_id: number;
  baslik: string;
  aciklama: string;
  son_teslim: string;
}

export interface Teslim {
  id: number;
  odev_id: number;
  icerik: string;
  dosya_yolu: string | null;
  teslim_tarihi: string;
  puan: number | null;
}

export interface Slayt {
  id: number;
  hafta: number;
  baslik: string;
}

export const SON_HAFTA = 14;

export interface Durum {
  hata?: string;
  tamam?: string;
}

export const DERS_SUTUNLARI =
  'id, ad, aciklama, ogretmen_id, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)';
export const ODEV_SUTUNLARI = 'id, ders_id, baslik, aciklama, son_teslim';
export const TESLIM_SUTUNLARI = 'id, odev_id, icerik, dosya_yolu, teslim_tarihi, puan';

// Dersin arayüzdeki rengi (0-4); her sayfada aynı kalır.
export function dersRengi(dersId: number) {
  return dersId % 5;
}

export function adSoyad(kisi: Kisi | null | undefined) {
  return kisi ? `${kisi.ad} ${kisi.soyad}` : '-';
}

// Bugünden son tarihe kalan takvim günü (Türkiye saatiyle).
export function kalanGun(tarih: string) {
  const gun = (d: Date) =>
    Date.parse(d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })) / 86_400_000;
  return gun(new Date(tarih)) - gun(new Date());
}

export function basHarfler(kisi: Kisi) {
  return (kisi.ad.charAt(0) + kisi.soyad.charAt(0)).toLocaleUpperCase('tr');
}

export function tarihYaz(tarih: string) {
  return new Date(tarih).toLocaleString('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  });
}
