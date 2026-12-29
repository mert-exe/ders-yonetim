import { dosyaAc } from '@/lib/dosyaAc';

// Ders slaytını açar.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return dosyaAc('slaytlar', 'ders-slaytlari', (await params).id);
}
