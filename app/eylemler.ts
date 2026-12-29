'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { oturumGerekli } from '@/lib/oturum';
import { sunucuIstemcisi } from '@/lib/supabase/sunucu';
import type { Durum } from '@/lib/tipler';

// Yetki denetimi veritabanındaki RLS politikalarıyla yapılır. Buradaki
// fonksiyonlar isteği iletir ve veritabanının yanıtını kullanıcıya açıklar.

const metin = (form: FormData, alan: string) => String(form.get(alan) ?? '').trim();

const YETKISIZ = 'Bu işlem için yetkiniz yok.';

function hataMesaji(kod: string | undefined, ozel: Record<string, string> = {}) {
  if (kod && ozel[kod]) return ozel[kod];
  if (kod === '42501') return YETKISIZ;
  return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
}

function basarili(tamam: string): Durum {
  revalidatePath('/', 'layout');
  return { tamam };
}

// ---- Hesap ve oturum ----

export async function hesapAc(_: Durum, form: FormData): Promise<Durum> {
  const ad = metin(form, 'ad');
  const soyad = metin(form, 'soyad');
  const eposta = metin(form, 'eposta');
  const sifre = String(form.get('sifre') ?? '');
  if (!ad || !soyad || !eposta || !sifre) return { hata: 'Bütün alanları doldurun.' };

  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.auth.signUp({
    email: eposta,
    password: sifre,
    options: { data: { ad, soyad } },
  });
  if (error) {
    const mesajlar: Record<string, string> = {
      user_already_exists: 'Bu e-posta adresiyle açılmış bir hesap var.',
      email_exists: 'Bu e-posta adresiyle açılmış bir hesap var.',
      weak_password: 'Şifre çok zayıf. En az 6 karakterli bir şifre girin.',
      email_address_invalid: 'Geçerli bir e-posta adresi girin.',
      validation_failed: 'Geçerli bir e-posta adresi girin.',
      over_email_send_rate_limit: 'Çok fazla istek gönderildi. Bir süre sonra tekrar deneyin.',
      over_request_rate_limit: 'Çok fazla istek gönderildi. Bir süre sonra tekrar deneyin.',
    };
    return { hata: mesajlar[error.code ?? ''] ?? 'Hesap açılamadı. Lütfen tekrar deneyin.' };
  }
  if (!data.session) {
    return { tamam: 'Hesabınız açıldı. E-postanıza gelen bağlantıyla adresinizi doğrulayıp giriş yapın.' };
  }
  redirect('/dersler');
}

export async function girisYap(_: Durum, form: FormData): Promise<Durum> {
  const supabase = await sunucuIstemcisi();
  const { error } = await supabase.auth.signInWithPassword({
    email: metin(form, 'eposta'),
    password: String(form.get('sifre') ?? ''),
  });
  if (error) {
    if (error.code === 'email_not_confirmed') return { hata: 'Önce e-posta adresinizi doğrulayın.' };
    if (error.code === 'invalid_credentials') return { hata: 'E-posta adresi veya şifre hatalı.' };
    return { hata: 'Giriş yapılamadı. Lütfen tekrar deneyin.' };
  }
  redirect('/dersler');
}

export async function cikisYap() {
  const supabase = await sunucuIstemcisi();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/giris');
}

// ---- Yönetim ----

export async function rolDegistir(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const { data, error } = await supabase
    .from('kullanicilar')
    .update({ rol: metin(form, 'rol') })
    .eq('id', metin(form, 'kullanici_id'))
    .select('id');
  if (error) {
    return {
      hata: hataMesaji(error.code, {
        '23503': 'Bu öğretmenin dersleri var. Önce derslerine başka bir öğretmen atayın.',
      }),
    };
  }
  if (!data.length) return { hata: YETKISIZ };
  return basarili('Rol değiştirildi.');
}

// ---- Dersler ----

export async function dersAc(_: Durum, form: FormData): Promise<Durum> {
  const { supabase, kullanici } = await oturumGerekli();
  const ad = metin(form, 'ad');
  if (!ad) return { hata: 'Ders adını girin.' };
  const ogretmenId = kullanici.rol === 'yonetici' ? metin(form, 'ogretmen_id') : kullanici.id;
  if (!ogretmenId) return { hata: 'Dersin öğretmenini seçin.' };

  const { error } = await supabase
    .from('dersler')
    .insert({ ad, aciklama: metin(form, 'aciklama'), ogretmen_id: ogretmenId });
  if (error) {
    return {
      hata: hataMesaji(error.code, { '23503': 'Derse yalnızca öğretmen rolündeki bir kullanıcı atanabilir.' }),
    };
  }
  return basarili('Ders açıldı.');
}

export async function dersGuncelle(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const ad = metin(form, 'ad');
  if (!ad) return { hata: 'Ders adını girin.' };
  const { data, error } = await supabase
    .from('dersler')
    .update({ ad, aciklama: metin(form, 'aciklama') })
    .eq('id', metin(form, 'ders_id'))
    .select('id');
  if (error) return { hata: hataMesaji(error.code) };
  if (!data.length) return { hata: YETKISIZ };
  return basarili('Ders bilgileri güncellendi.');
}

export async function ogretmenAta(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const { data, error } = await supabase
    .from('dersler')
    .update({ ogretmen_id: metin(form, 'ogretmen_id') })
    .eq('id', metin(form, 'ders_id'))
    .select('id');
  if (error) {
    return {
      hata: hataMesaji(error.code, { '23503': 'Derse yalnızca öğretmen rolündeki bir kullanıcı atanabilir.' }),
    };
  }
  if (!data.length) return { hata: YETKISIZ };
  return basarili('Dersin öğretmeni değiştirildi.');
}

// ---- Ders kayıtları ----

export async function derseKaydol(_: Durum, form: FormData): Promise<Durum> {
  const { supabase, kullanici } = await oturumGerekli();
  const { error } = await supabase
    .from('kayitlar')
    .insert({ ogrenci_id: kullanici.id, ders_id: metin(form, 'ders_id') });
  if (error) {
    return {
      hata: hataMesaji(error.code, { '23505': 'Kayıt reddedildi: Bu derse zaten kayıtlısınız.' }),
    };
  }
  return basarili('Derse kaydoldunuz.');
}

export async function ogrenciKaydet(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const ogrenciId = metin(form, 'ogrenci_id');
  if (!ogrenciId) return { hata: 'Bir öğrenci seçin.' };
  const { error } = await supabase
    .from('kayitlar')
    .insert({ ogrenci_id: ogrenciId, ders_id: metin(form, 'ders_id') });
  if (error) {
    return {
      hata: hataMesaji(error.code, { '23505': 'Kayıt reddedildi: Öğrenci bu derse zaten kayıtlı.' }),
    };
  }
  return basarili('Öğrenci derse kaydedildi.');
}

export async function kayitSil(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const { data, error } = await supabase
    .from('kayitlar')
    .delete()
    .eq('ders_id', metin(form, 'ders_id'))
    .eq('ogrenci_id', metin(form, 'ogrenci_id'))
    .select('ders_id');
  if (error) return { hata: hataMesaji(error.code) };
  if (!data.length) return { hata: 'Kayıt bulunamadı veya bu işlem için yetkiniz yok.' };
  return basarili('Ders kaydı silindi.');
}

// ---- Ödev ve puanlama ----

export async function odevEkle(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const baslik = metin(form, 'baslik');
  const sonTeslim = metin(form, 'son_teslim');
  if (!baslik || !sonTeslim) return { hata: 'Başlık ve son teslim tarihi boş bırakılamaz.' };
  // Formdaki tarih Türkiye saatidir (UTC+3).
  const tarih = new Date(`${sonTeslim}+03:00`);
  if (Number.isNaN(tarih.getTime())) return { hata: 'Geçerli bir son teslim tarihi girin.' };

  const { error } = await supabase.from('odevler').insert({
    ders_id: metin(form, 'ders_id'),
    baslik,
    aciklama: metin(form, 'aciklama'),
    son_teslim: tarih.toISOString(),
  });
  if (error) return { hata: hataMesaji(error.code) };
  return basarili('Ödev eklendi.');
}

export async function puanVer(_: Durum, form: FormData): Promise<Durum> {
  const { supabase } = await oturumGerekli();
  const girilen = metin(form, 'puan').replace(',', '.');
  const puan = Number(girilen);
  if (girilen === '' || Number.isNaN(puan)) return { hata: 'Bir puan girin.' };

  const { data, error } = await supabase
    .from('teslimler')
    .update({ puan })
    .eq('id', metin(form, 'teslim_id'))
    .select('id');
  if (error) {
    const aralik = 'Puan 0 ile 100 arasında olmalıdır.';
    return { hata: hataMesaji(error.code, { '23514': aralik, '22003': aralik }) };
  }
  if (!data.length) return { hata: YETKISIZ };
  return basarili('Puan kaydedildi.');
}
