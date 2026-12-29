import { dosyaAc } from '@/lib/dosyaAc';

// Teslime eklenen dosyayı açar.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return dosyaAc('teslimler', 'teslim-dosyalari', (await params).id);
}
