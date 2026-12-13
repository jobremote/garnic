import { describe, expect, it } from 'vitest';
import { fitWithin, MAX_WIDTH, shrinkImage } from './shrink-image';

describe('reduzir imagens antes de enviar (C6)', () => {
  it('limita a largura e mantém a proporção; imagem pequena não cresce', () => {
    expect(fitWithin(4000, 3000, MAX_WIDTH.cover)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(300, 300, MAX_WIDTH.avatar)).toEqual({ width: 300, height: 300 });
  });

  it('sem canvas no ambiente, envia o arquivo original', async () => {
    const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
    expect(await shrinkImage(file, 'avatar')).toBe(file);
  });
});
