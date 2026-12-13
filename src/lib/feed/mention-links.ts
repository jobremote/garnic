/**
 * Partes do texto de um post, com os "@Nome do jogo" dos jogos marcados separados (C12, 30/11/2026), para a tela
 * transformá-los em link para a página do jogo. Só vira link o que é exatamente "@" + nome de um jogo marcado; nomes
 * mais longos têm preferência ("@Persona 5 Royal" antes de "@Persona 5").
 */
export type MentionPart = { kind: 'text'; text: string } | { kind: 'game'; text: string; href: string };

export function splitMentions(body: string, games: { name: string; href?: string }[]): MentionPart[] {
  const linked = games.filter((game): game is { name: string; href: string } => Boolean(game.href && game.name)).sort((a, b) => b.name.length - a.name.length);
  if (linked.length === 0 || !body.includes('@')) return [{ kind: 'text', text: body }];
  const parts: MentionPart[] = [];
  let text = '';
  let at = 0;
  while (at < body.length) {
    const game = body[at] === '@' ? linked.find((item) => body.startsWith(item.name, at + 1)) : undefined;
    if (game) {
      if (text) parts.push({ kind: 'text', text });
      text = '';
      parts.push({ kind: 'game', text: `@${game.name}`, href: game.href });
      at += game.name.length + 1;
    } else {
      text += body[at];
      at += 1;
    }
  }
  if (text) parts.push({ kind: 'text', text });
  return parts;
}
