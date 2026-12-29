// Storage yalnızca sınırlı karakterlere izin verdiği için dosya adını sadeleştirir.
export function guvenliAd(ad: string) {
  return ad
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9._-]+/g, (parca) => (/^\p{M}+$/u.test(parca) ? '' : '_'))
    .slice(-100);
}
