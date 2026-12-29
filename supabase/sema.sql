-- WEB 203 Final Projesi - Ders Yönetim Sistemi
-- Supabase panelinde SQL Editor'e yapıştırılıp bir kez çalıştırılır.

begin;

-- =====================================================================
-- 1. TABLOLAR VE KISITLAR
-- =====================================================================

create type public.kullanici_rolu as enum ('ogrenci', 'ogretmen', 'yonetici');

-- Her Supabase Auth hesabına karşılık gelen profil.
create table public.kullanicilar (
  id    uuid primary key references auth.users (id) on delete cascade,
  ad    text not null,
  soyad text not null,
  rol   public.kullanici_rolu not null default 'ogrenci',
  -- dersler tablosundaki birleşik yabancı anahtar için gereklidir.
  constraint kullanicilar_id_rol_tekil unique (id, rol)
);

-- Dersler ve atanmış öğretmen.
-- ogretmen_rol her zaman 'ogretmen' değerindedir. Birleşik yabancı anahtar
-- sayesinde derse yalnızca öğretmen rolündeki bir kullanıcı atanabilir ve
-- üzerinde ders bulunan bir öğretmenin rolü değiştirilemez.
create table public.dersler (
  id           bigint generated always as identity primary key,
  ad           text not null,
  aciklama     text not null default '',
  ogretmen_id  uuid not null,
  ogretmen_rol public.kullanici_rolu not null
               generated always as ('ogretmen'::public.kullanici_rolu) stored,
  constraint dersler_ad_dolu check (btrim(ad) <> ''),
  constraint dersler_ogretmen_fk foreign key (ogretmen_id, ogretmen_rol)
    references public.kullanicilar (id, rol)
);

-- Ders kayıtları. Birincil anahtar aynı derse ikinci kaydı engeller.
create table public.kayitlar (
  ogrenci_id uuid not null,
  ders_id    bigint not null,
  constraint kayitlar_pk primary key (ogrenci_id, ders_id),
  constraint kayitlar_ogrenci_fk foreign key (ogrenci_id)
    references public.kullanicilar (id) on delete cascade,
  constraint kayitlar_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete cascade
);

-- Derslere verilen ödevler.
create table public.odevler (
  id         bigint generated always as identity primary key,
  ders_id    bigint not null,
  baslik     text not null,
  aciklama   text not null default '',
  son_teslim timestamptz not null,
  constraint odevler_baslik_dolu check (btrim(baslik) <> ''),
  constraint odevler_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete restrict
);

-- Ödev teslimleri. Dosyanın kendisi Storage'da, yalnızca yolu burada tutulur.
create table public.teslimler (
  id            bigint generated always as identity primary key,
  odev_id       bigint not null,
  ogrenci_id    uuid not null,
  icerik        text not null,
  dosya_yolu    text,
  teslim_tarihi timestamptz not null default now(),
  puan          numeric(5, 2),
  constraint teslimler_tek_teslim unique (odev_id, ogrenci_id),
  constraint teslimler_icerik_dolu check (btrim(icerik) <> ''),
  constraint teslimler_puan_araligi check (puan between 0 and 100),
  -- Dosya yolu teslimi yapan öğrencinin ve ödevin klasöründe olmalıdır.
  constraint teslimler_dosya_yolu_gecerli check (
    starts_with(dosya_yolu, ogrenci_id::text || '/' || odev_id::text || '/')
  ),
  constraint teslimler_odev_fk foreign key (odev_id)
    references public.odevler (id) on delete restrict,
  constraint teslimler_ogrenci_fk foreign key (ogrenci_id)
    references public.kullanicilar (id) on delete cascade
);

create index dersler_ogretmen_idx   on public.dersler (ogretmen_id);
create index kayitlar_ders_idx      on public.kayitlar (ders_id);
create index odevler_ders_idx       on public.odevler (ders_id);
create index teslimler_ogrenci_idx  on public.teslimler (ogrenci_id);

-- =====================================================================
-- 2. YARDIMCI FONKSİYONLAR
--    RLS politikalarının birbirini sonsuz döngüde çağırmaması için
--    "security definer" olarak, API'ye açık olmayan bir şemada tutulur.
-- =====================================================================

create schema ozel;
revoke all on schema ozel from public;
grant usage on schema ozel to authenticated;

-- Oturumdaki kullanıcının rolü.
create function ozel.rolum()
returns public.kullanici_rolu
language sql stable security definer set search_path = ''
as $$
  select k.rol from public.kullanicilar k where k.id = (select auth.uid())
$$;

-- Verilen kullanıcı öğrenci rolünde mi?
create function ozel.ogrenci_mi(p_kullanici_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.kullanicilar k
    where k.id = p_kullanici_id and k.rol = 'ogrenci'
  )
$$;

-- Oturumdaki kullanıcı o anda bu derse atanmış öğretmen mi?
create function ozel.dersin_ogretmeniyim(p_ders_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.dersler d
    where d.id = p_ders_id and d.ogretmen_id = (select auth.uid())
  )
$$;

-- Oturumdaki kullanıcı bu ödevin dersine o anda atanmış öğretmen mi?
create function ozel.odevin_ogretmeniyim(p_odev_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.odevler o
    join public.dersler d on d.id = o.ders_id
    where o.id = p_odev_id and d.ogretmen_id = (select auth.uid())
  )
$$;

-- Oturumdaki kullanıcı bu derse kayıtlı mı?
create function ozel.derse_kayitliyim(p_ders_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.kayitlar ky
    where ky.ders_id = p_ders_id and ky.ogrenci_id = (select auth.uid())
  )
$$;

-- Oturumdaki kullanıcı bu ödevin dersine kayıtlı mı?
create function ozel.odevin_dersine_kayitliyim(p_odev_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.odevler o
    join public.kayitlar ky on ky.ders_id = o.ders_id
    where o.id = p_odev_id and ky.ogrenci_id = (select auth.uid())
  )
$$;

-- Oturumdaki kullanıcı bu ödeve teslim yapmış mı?
create function ozel.odeve_teslim_yaptim(p_odev_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.teslimler t
    where t.odev_id = p_odev_id and t.ogrenci_id = (select auth.uid())
  )
$$;

-- Verilen kullanıcı, oturumdaki öğretmenin derslerinden birine kayıtlı öğrenci mi?
create function ozel.ogrencim_mi(p_kullanici_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.kayitlar ky
    join public.dersler d on d.id = ky.ders_id
    join public.kullanicilar k on k.id = ky.ogrenci_id
    where ky.ogrenci_id = p_kullanici_id
      and k.rol = 'ogrenci'
      and d.ogretmen_id = (select auth.uid())
  )
$$;

-- Dosya yolu <öğrenci id>/<ödev id>/<dosya adı> biçimindedir. Öğrenci yalnızca
-- kendi klasörüne, kayıtlı olduğu dersin henüz teslim yapmadığı ödevi için yükler.
create function ozel.dosya_yukleyebilirim(p_yol text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.odevler o
    join public.kayitlar ky on ky.ders_id = o.ders_id
    where ky.ogrenci_id = (select auth.uid())
      and starts_with(p_yol, ky.ogrenci_id::text || '/' || o.id::text || '/')
      and not exists (
        select 1 from public.teslimler t
        where t.odev_id = o.id and t.ogrenci_id = ky.ogrenci_id
      )
  )
$$;

-- Dosya, oturumdaki öğretmenin derslerindeki bir teslime mi ait?
create function ozel.dosyanin_ogretmeniyim(p_yol text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.teslimler t
    join public.odevler o on o.id = t.odev_id
    join public.dersler d on d.id = o.ders_id
    where t.dosya_yolu = p_yol and d.ogretmen_id = (select auth.uid())
  )
$$;

revoke all on all functions in schema ozel from public;
grant execute on all functions in schema ozel to authenticated;

-- =====================================================================
-- 3. TETİKLEYİCİLER
-- =====================================================================

-- Hesap açıldığında öğrenci rolüyle profil oluşturur. Rol hiçbir zaman
-- istemciden gelen veriden okunmaz.
create function ozel.profil_olustur()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.kullanicilar (id, ad, soyad, rol)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'ad'), ''), 'İsimsiz'),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'soyad'), ''), 'Kullanıcı'),
    'ogrenci'
  );
  return new;
end;
$$;
revoke all on function ozel.profil_olustur() from public;

create trigger hesap_acilinca_profil_olustur
  after insert on auth.users
  for each row execute function ozel.profil_olustur();

-- Bu dosya çalıştırılmadan önce açılmış hesaplar varsa onlara da profil açar.
insert into public.kullanicilar (id, ad, soyad)
select u.id,
       coalesce(nullif(btrim(u.raw_user_meta_data ->> 'ad'), ''), 'İsimsiz'),
       coalesce(nullif(btrim(u.raw_user_meta_data ->> 'soyad'), ''), 'Kullanıcı')
from auth.users u
on conflict (id) do nothing;

-- Teslim oluşturulurken puan boş olmalıdır.
create function ozel.teslim_puansiz_olmali()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.puan is not null then
    raise exception 'Teslim oluşturulurken puan boş olmalıdır.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function ozel.teslim_puansiz_olmali() from public;

create trigger teslim_puansiz_olmali
  before insert on public.teslimler
  for each row execute function ozel.teslim_puansiz_olmali();

-- Yönetici derse öğretmen atar; ders bilgilerini yalnızca dersin öğretmeni günceller.
create function ozel.ders_guncelleme_kurali()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and ozel.rolum() = 'yonetici'
     and (new.ad, new.aciklama) is distinct from (old.ad, old.aciklama) then
    raise exception 'Ders bilgilerini yalnızca dersin öğretmeni güncelleyebilir.'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;
revoke all on function ozel.ders_guncelleme_kurali() from public;

create trigger ders_guncelleme_kurali
  before update on public.dersler
  for each row execute function ozel.ders_guncelleme_kurali();

-- =====================================================================
-- 4. TABLO YETKİLERİ
--    Oturum açmamış kullanıcılar (anon) hiçbir tabloya erişemez.
--    Oturum açmış kullanıcılara yalnızca gereken işlemler ve sütunlar açılır.
-- =====================================================================

revoke all on public.kullanicilar, public.dersler, public.kayitlar,
              public.odevler, public.teslimler
  from public, anon, authenticated;

grant select on public.kullanicilar, public.dersler, public.kayitlar,
                public.odevler, public.teslimler
  to authenticated;

grant update (rol) on public.kullanicilar to authenticated;

grant insert (ad, aciklama, ogretmen_id),
      update (ad, aciklama, ogretmen_id) on public.dersler to authenticated;

grant insert (ogrenci_id, ders_id), delete on public.kayitlar to authenticated;

grant insert (ders_id, baslik, aciklama, son_teslim) on public.odevler to authenticated;

grant insert (odev_id, ogrenci_id, icerik, dosya_yolu, puan),
      update (puan) on public.teslimler to authenticated;

-- =====================================================================
-- 5. SATIR DÜZEYİNDE GÜVENLİK (RLS)
-- =====================================================================

alter table public.kullanicilar enable row level security;
alter table public.dersler      enable row level security;
alter table public.kayitlar     enable row level security;
alter table public.odevler      enable row level security;
alter table public.teslimler    enable row level security;

-- ---- kullanicilar ----
create policy "Kendi profilini görür" on public.kullanicilar
  for select to authenticated
  using (id = (select auth.uid()));

create policy "Öğretmen profillerini herkes görür" on public.kullanicilar
  for select to authenticated
  using (rol = 'ogretmen' and (select ozel.rolum()) is not null);

create policy "Öğretmen kendi öğrencilerini görür" on public.kullanicilar
  for select to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.ogrencim_mi(id));

create policy "Yönetici bütün profilleri görür" on public.kullanicilar
  for select to authenticated
  using ((select ozel.rolum()) = 'yonetici');

create policy "Yönetici rolleri değiştirir" on public.kullanicilar
  for update to authenticated
  using ((select ozel.rolum()) = 'yonetici')
  with check ((select ozel.rolum()) = 'yonetici');

-- ---- dersler ----
create policy "Bütün dersleri herkes görür" on public.dersler
  for select to authenticated
  using ((select ozel.rolum()) is not null);

create policy "Öğretmen kendi adına ders açar" on public.dersler
  for insert to authenticated
  with check ((select ozel.rolum()) = 'ogretmen' and ogretmen_id = (select auth.uid()));

create policy "Yönetici ders açar" on public.dersler
  for insert to authenticated
  with check ((select ozel.rolum()) = 'yonetici');

-- "with check" yeni satırda da öğretmenin aynı kişi olmasını zorunlu kılar;
-- böylece öğretmen dersin öğretmenini değiştiremez.
create policy "Öğretmen kendi dersini günceller" on public.dersler
  for update to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ogretmen_id = (select auth.uid()))
  with check ((select ozel.rolum()) = 'ogretmen' and ogretmen_id = (select auth.uid()));

create policy "Yönetici öğretmen atar" on public.dersler
  for update to authenticated
  using ((select ozel.rolum()) = 'yonetici')
  with check ((select ozel.rolum()) = 'yonetici');

-- ---- kayitlar ----
create policy "Öğrenci kendi kayıtlarını görür" on public.kayitlar
  for select to authenticated
  using ((select ozel.rolum()) = 'ogrenci' and ogrenci_id = (select auth.uid()));

create policy "Öğretmen kendi derslerinin kayıtlarını görür" on public.kayitlar
  for select to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.dersin_ogretmeniyim(ders_id));

create policy "Yönetici bütün kayıtları görür" on public.kayitlar
  for select to authenticated
  using ((select ozel.rolum()) = 'yonetici');

create policy "Öğrenci yalnızca kendisini kaydeder" on public.kayitlar
  for insert to authenticated
  with check ((select ozel.rolum()) = 'ogrenci' and ogrenci_id = (select auth.uid()));

create policy "Yönetici öğrenciyi derse kaydeder" on public.kayitlar
  for insert to authenticated
  with check ((select ozel.rolum()) = 'yonetici' and ozel.ogrenci_mi(ogrenci_id));

create policy "Yönetici ders kaydını siler" on public.kayitlar
  for delete to authenticated
  using ((select ozel.rolum()) = 'yonetici');

-- ---- odevler ----
create policy "Öğrenci erişebildiği ödevleri görür" on public.odevler
  for select to authenticated
  using (
    (select ozel.rolum()) = 'ogrenci'
    and (ozel.derse_kayitliyim(ders_id) or ozel.odeve_teslim_yaptim(id))
  );

create policy "Öğretmen kendi derslerinin ödevlerini görür" on public.odevler
  for select to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.dersin_ogretmeniyim(ders_id));

create policy "Yönetici bütün ödevleri görür" on public.odevler
  for select to authenticated
  using ((select ozel.rolum()) = 'yonetici');

create policy "Öğretmen kendi derslerine ödev ekler" on public.odevler
  for insert to authenticated
  with check ((select ozel.rolum()) = 'ogretmen' and ozel.dersin_ogretmeniyim(ders_id));

-- ---- teslimler ----
create policy "Öğrenci kendi teslimlerini görür" on public.teslimler
  for select to authenticated
  using ((select ozel.rolum()) = 'ogrenci' and ogrenci_id = (select auth.uid()));

create policy "Öğretmen kendi derslerindeki teslimleri görür" on public.teslimler
  for select to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.odevin_ogretmeniyim(odev_id));

create policy "Yönetici bütün teslimleri görür" on public.teslimler
  for select to authenticated
  using ((select ozel.rolum()) = 'yonetici');

create policy "Öğrenci kayıtlı olduğu dersin ödevine teslim ekler" on public.teslimler
  for insert to authenticated
  with check (
    (select ozel.rolum()) = 'ogrenci'
    and ogrenci_id = (select auth.uid())
    and puan is null
    and ozel.odevin_dersine_kayitliyim(odev_id)
  );

create policy "Öğretmen kendi derslerindeki teslimleri puanlar" on public.teslimler
  for update to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.odevin_ogretmeniyim(odev_id))
  with check ((select ozel.rolum()) = 'ogretmen' and ozel.odevin_ogretmeniyim(odev_id));

-- =====================================================================
-- 6. TESLİMİ YAPAN ÖĞRENCİNİN ADI
--    Öğretmen, kaydı sonradan silinen öğrencinin profilini göremez; ancak
--    kendi dersindeki teslimleri öğrencinin adıyla görmelidir. Bu fonksiyon
--    yalnızca dersin öğretmenine ve yöneticiye, teslimlerdeki adları verir.
-- =====================================================================

create function public.teslim_ogrencileri(p_ders_id bigint)
returns table (teslim_id bigint, ad text, soyad text)
language sql stable security definer set search_path = ''
as $$
  select t.id, k.ad, k.soyad
  from public.teslimler t
  join public.odevler o on o.id = t.odev_id
  join public.kullanicilar k on k.id = t.ogrenci_id
  where o.ders_id = p_ders_id
    and (
      (ozel.rolum() = 'ogretmen' and ozel.dersin_ogretmeniyim(p_ders_id))
      or ozel.rolum() = 'yonetici'
    )
$$;
revoke all on function public.teslim_ogrencileri(bigint) from public, anon;
grant execute on function public.teslim_ogrencileri(bigint) to authenticated;

-- =====================================================================
-- 7. DOSYALAR (Supabase Storage)
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('teslim-dosyalari', 'teslim-dosyalari', false)
on conflict (id) do update set public = false;

create policy "Öğrenci kendi teslimine dosya yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'teslim-dosyalari'
    and (select ozel.rolum()) = 'ogrenci'
    and ozel.dosya_yukleyebilirim(name)
  );

create policy "Öğrenci kendi dosyalarını görür" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'teslim-dosyalari'
    and (select ozel.rolum()) = 'ogrenci'
    and starts_with(name, (select auth.uid())::text || '/')
  );

create policy "Öğretmen kendi derslerindeki teslim dosyalarını görür" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'teslim-dosyalari'
    and (select ozel.rolum()) = 'ogretmen'
    and ozel.dosyanin_ogretmeniyim(name)
  );

create policy "Yönetici bütün dosyaları görür" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'teslim-dosyalari'
    and (select ozel.rolum()) = 'yonetici'
  );

-- =====================================================================
-- 8. HAFTALIK SLAYTLAR
--    Öğretmen kendi dersine hafta hafta slayt yükler. Slaytları dersin
--    kayıtlı öğrencileri, o anda atanmış öğretmeni ve yönetici görür.
-- =====================================================================

create table public.slaytlar (
  id         bigint generated always as identity primary key,
  ders_id    bigint not null,
  hafta      smallint not null,
  baslik     text not null,
  dosya_yolu text not null,
  constraint slaytlar_hafta_araligi check (hafta between 1 and 14),
  constraint slaytlar_baslik_dolu check (btrim(baslik) <> ''),
  constraint slaytlar_dosya_tekil unique (dosya_yolu),
  -- Dosya, dersin kendi klasöründe olmalıdır.
  constraint slaytlar_dosya_yolu_gecerli check (starts_with(dosya_yolu, ders_id::text || '/')),
  constraint slaytlar_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete restrict
);

create index slaytlar_ders_idx on public.slaytlar (ders_id, hafta);

-- Dosya yolu <ders id>/<dosya adı> biçimindedir.
create function ozel.slayt_klasorunun_ogretmeniyim(p_yol text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.dersler d
    where d.ogretmen_id = (select auth.uid())
      and starts_with(p_yol, d.id::text || '/')
  )
$$;

create function ozel.slayt_klasorune_kayitliyim(p_yol text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.kayitlar ky
    where ky.ogrenci_id = (select auth.uid())
      and starts_with(p_yol, ky.ders_id::text || '/')
  )
$$;

revoke all on function ozel.slayt_klasorunun_ogretmeniyim(text),
                       ozel.slayt_klasorune_kayitliyim(text) from public;
grant execute on function ozel.slayt_klasorunun_ogretmeniyim(text),
                          ozel.slayt_klasorune_kayitliyim(text) to authenticated;

revoke all on public.slaytlar from public, anon, authenticated;
grant select, insert (ders_id, hafta, baslik, dosya_yolu) on public.slaytlar to authenticated;

alter table public.slaytlar enable row level security;

create policy "Öğrenci kayıtlı olduğu dersin slaytlarını görür" on public.slaytlar
  for select to authenticated
  using ((select ozel.rolum()) = 'ogrenci' and ozel.derse_kayitliyim(ders_id));

create policy "Öğretmen kendi derslerinin slaytlarını görür" on public.slaytlar
  for select to authenticated
  using ((select ozel.rolum()) = 'ogretmen' and ozel.dersin_ogretmeniyim(ders_id));

create policy "Yönetici bütün slaytları görür" on public.slaytlar
  for select to authenticated
  using ((select ozel.rolum()) = 'yonetici');

create policy "Öğretmen kendi dersine slayt ekler" on public.slaytlar
  for insert to authenticated
  with check ((select ozel.rolum()) = 'ogretmen' and ozel.dersin_ogretmeniyim(ders_id));

insert into storage.buckets (id, name, public)
values ('ders-slaytlari', 'ders-slaytlari', false)
on conflict (id) do update set public = false;

create policy "Öğretmen kendi dersine slayt yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'ders-slaytlari'
    and (select ozel.rolum()) = 'ogretmen'
    and ozel.slayt_klasorunun_ogretmeniyim(name)
  );

create policy "Slayt dosyalarını dersin üyeleri görür" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ders-slaytlari'
    and case (select ozel.rolum())
      when 'ogrenci'  then ozel.slayt_klasorune_kayitliyim(name)
      when 'ogretmen' then ozel.slayt_klasorunun_ogretmeniyim(name)
      when 'yonetici' then true
      else false
    end
  );

commit;
