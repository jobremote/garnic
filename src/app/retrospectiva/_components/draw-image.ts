/**
 * A imagem para compartilhar (Figma: "Top 5" e "Variação – Top 3", 360×640 exportado em 3x = 1080×1920), desenhada no próprio aparelho.
 * As capas do IGDB permitem leitura entre origens, então nada passa pelo nosso servidor. As cores são as do tema
 * escuro do NogasDS, fixas: a imagem é sempre a mesma, qualquer que seja o tema de quem gera.
 */
import { retroMessages as t } from '@/lib/retro/messages';
import { retroStats, TOP_SIZE, topSize, type RetroGame } from '@/lib/retro/rules';

const COLOR = { background: '#252525', text: '#ffffff', muted: '#a3a3a3', accent: '#7cacc4', placeholder: '#383838' };
const SCALE = 3;
const WIDTH = 360;
const HEIGHT = 640;
const MARGIN = 28;

function loadCover(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null); // sem a capa, o quadro fica cinza e a imagem sai mesmo assim
    image.src = url.replace('/t_cover_big/', '/t_cover_big_2x/');
  });
}

/** Corta o texto com reticências para caber na largura. */
function fit(context: CanvasRenderingContext2D, text: string, width: number): string {
  if (context.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement | null, x: number, y: number, width: number, height: number) {
  context.fillStyle = COLOR.placeholder;
  context.fillRect(x, y, width, height);
  if (!image) return;
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale;
  const sh = height / scale;
  context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
}

export async function drawRetroImage(ranked: RetroGame[], username: string): Promise<Blob> {
  const top = ranked.slice(0, topSize(ranked.length));
  const podium = ranked.length < TOP_SIZE;
  await Promise.all(['300', '400', '500', '700'].map((weight) => document.fonts.load(`${weight} 20px Inter`)));
  const covers = await Promise.all(top.map((game) => loadCover(game.coverUrl)));

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas indisponível');
  context.scale(SCALE, SCALE);
  context.textBaseline = 'middle';

  const write = (text: string, x: number, y: number, font: string, color: string) => {
    context.font = `${font} Inter, sans-serif`;
    context.fillStyle = color;
    context.fillText(text, x, y);
    return context.measureText(text).width;
  };

  context.fillStyle = COLOR.background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const brand = write('Gar', MARGIN, 40, '300 20px', COLOR.text);
  write('nic', MARGIN + brand, 40, '700 20px', COLOR.text);
  write(t.imageTitle, MARGIN, 75, '300 28px', COLOR.text);

  /** Texto em até `lines` linhas; o que não couber termina em reticências. */
  const wrap = (text: string, x: number, firstMiddle: number, width: number, lineHeight: number, lines: number, font: string) => {
    context.font = `${font} Inter, sans-serif`;
    const words = text.split(' ');
    const rows: string[] = [];
    while (words.length > 0 && rows.length < lines - 1) {
      let row = words.shift() as string;
      while (words.length > 0 && context.measureText(`${row} ${words[0]}`).width <= width) row += ` ${words.shift()}`;
      rows.push(fit(context, row, width));
    }
    if (words.length > 0) rows.push(fit(context, words.join(' '), width));
    rows.forEach((row, index) => write(row, x, firstMiddle + index * lineHeight, font, COLOR.text));
    return rows.length;
  };

  const frame = (x: number, y: number, width: number, height: number) => {
    context.strokeStyle = COLOR.placeholder;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  };

  /** Top 3: o primeiro grande, o segundo e o terceiro lado a lado. */
  const drawPodium = () => {
    top.forEach((game, index) => {
      if (index === 0) {
        drawCover(context, covers[0], MARGIN, 112, 166, 221);
        frame(MARGIN, 112, 166, 221);
        write('1º', 208, 226, '700 48px', COLOR.accent);
        const rows = wrap(game.name, 208, 268, 130, 18, 3, '500 15px');
        const rating = game.rating ?? 0;
        write('★'.repeat(rating) + '☆'.repeat(5 - rating), 208, 273 + rows * 18, '400 13px', COLOR.muted);
        return;
      }
      const x = index === 1 ? MARGIN : MARGIN + 159;
      drawCover(context, covers[index], x, 353, 66, 88);
      frame(x, 353, 66, 88);
      write(`${index + 1}º`, x + 74, 365, '700 20px', COLOR.accent);
      wrap(game.name, x + 74, 386, 76, 13, 3, '500 11px');
    });
  };

  let y = 113;
  (podium ? [] : top).forEach((game, index) => {
    const first = index === 0;
    const width = first ? 77 : 44;
    const height = first ? 103 : 58;
    const middle = y + height / 2;
    write(String(index + 1), MARGIN, middle, '700 24px', first ? COLOR.accent : COLOR.text);
    drawCover(context, covers[index], 62, y, width, height);
    const nameX = 62 + width + 13;
    context.font = `500 ${first ? 16 : 14}px Inter, sans-serif`;
    write(fit(context, game.name, WIDTH - MARGIN / 2 - nameX), nameX, middle, `500 ${first ? 16 : 14}px`, COLOR.text);
    y += height + 10;
  });

  if (podium) drawPodium();

  const stats = retroStats(ranked);
  const columns: [string, string][] = [[String(stats.count), t.imageCount(stats.count)]];
  if (stats.hours > 0) columns.push([`${stats.hours} h`, t.imageHours]);
  if (stats.average) columns.push([stats.average, t.imageAverage]);
  // No Top 3 os números ficam em três colunas iguais, um pouco acima.
  const valueY = podium ? 481 : 527;
  let x = MARGIN;
  for (const [value, label] of columns) {
    const valueWidth = write(value, x, valueY, '700 32px', COLOR.text);
    const labelWidth = write(label, x, valueY + 28, '400 11px', COLOR.muted);
    x += podium ? 107 : Math.max(valueWidth, labelWidth) + 28;
  }

  write(`@${username}`, MARGIN, 611, '500 12px', COLOR.text);
  context.textAlign = 'right';
  write('garnicgames.com', WIDTH - MARGIN, 611, '400 12px', COLOR.muted);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('sem imagem'))), 'image/png'));
}
