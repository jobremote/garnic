import type { ImageKind } from '@/lib/profile/images';

/**
 * Largura máxima de cada tipo de imagem (C6, 30/11/2026): fotos de celular chegam com 3 a 5 MB e 4000 px. Reduzir
 * antes de enviar deixa as páginas mais leves e multiplica o que cabe no armazenamento. O avatar aparece no máximo a
 * 96 px (2x em telas densas = 192); 400 sobra.
 */
export const MAX_WIDTH: Record<ImageKind, number> = { avatar: 400, cover: 1600, screenshot: 1920, post: 1600 };
const QUALITY = 0.85;

/** Nova largura e altura, sem passar do máximo e sem aumentar imagem pequena. */
export function fitWithin(width: number, height: number, maxWidth: number): { width: number; height: number } {
  if (width <= maxWidth) return { width, height };
  return { width: maxWidth, height: Math.round((height * maxWidth) / width) };
}

/**
 * Reduz a imagem e converte para WebP no navegador. Se o navegador não conseguir (sem canvas ou sem WebP) ou se o
 * resultado não ficar menor, envia o arquivo original: reduzir nunca impede o envio.
 */
export async function shrinkImage(file: File, kind: ImageKind): Promise<File> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const size = fitWithin(bitmap.width, bitmap.height, MAX_WIDTH[kind]);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', QUALITY));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}
