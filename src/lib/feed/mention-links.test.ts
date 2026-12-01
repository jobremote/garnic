import { describe, expect, it } from 'vitest';
import { splitMentions } from './mention-links';

const games = [
  { name: 'Persona 5', href: '/jogo/persona-5' },
  { name: 'Persona 5 Royal', href: '/jogo/persona-5-royal' },
  { name: 'Hades', href: '/jogo/hades' },
];

describe('"@Nome do jogo" vira link (C12)', () => {
  it('separa as menções dos jogos marcados, com o nome mais longo primeiro', () => {
    expect(splitMentions('Zerei @Persona 5 Royal e @Hades!', games)).toEqual([
      { kind: 'text', text: 'Zerei ' },
      { kind: 'game', text: '@Persona 5 Royal', href: '/jogo/persona-5-royal' },
      { kind: 'text', text: ' e ' },
      { kind: 'game', text: '@Hades', href: '/jogo/hades' },
      { kind: 'text', text: '!' },
    ]);
  });

  it('e-mail, "@" solto e jogo não marcado continuam texto', () => {
    expect(splitMentions('ana@email.com @ @Celeste', games)).toEqual([{ kind: 'text', text: 'ana@email.com @ @Celeste' }]);
  });

  it('sem jogos com página, é só texto', () => {
    expect(splitMentions('@Hades', [{ name: 'Hades' }])).toEqual([{ kind: 'text', text: '@Hades' }]);
  });
});
