// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GameShelf, type ShelfData } from './GameShelf';
import { ShelfGallery, type GalleryCard } from './ShelfGallery';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('../shelf-actions', () => ({
  viewEntryAction: vi.fn().mockResolvedValue({ ok: true, entry: { entryId: 'g1', own: true, name: 'Elden Ring', tags: [], reportedByViewer: false, started: { month: null, year: null }, ended: { month: null, year: null } } }),
  reportScreenshotAction: vi.fn(),
}));

const many = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ entryId: `e${index}`, name: `Jogo ${index + 1}`, detail: '', tags: [] }));
const board = (zerado: number): ShelfData => ({ 'quero-jogar': [], parado: [], jogando: many(3), zerado: many(zerado) });

describe('kanban: até 10 jogos por coluna', () => {
  it('mostra os 10 primeiros e o link para a galeria com o total', () => {
    render(<GameShelf columns={board(24)} own={false} title="Game Shelf" tags={[]} uploadMode="local" userId="u1" galleryPath="/perfil/ana/jogos" />);
    const column = screen.getByRole('region', { name: 'Zerado' });
    expect(within(column).getAllByRole('article')).toHaveLength(10);
    expect(within(column).getByText('Jogo 10')).toBeInTheDocument();
    expect(within(column).queryByText('Jogo 11')).toBeNull();
    expect(within(column).getByText('24')).toBeInTheDocument();
    expect(within(column).getByRole('link', { name: 'Ver todos os 24 jogos' })).toHaveAttribute('href', '/perfil/ana/jogos/zerado');
  });

  it('com até 10 jogos não aparece o link', () => {
    render(<GameShelf columns={board(10)} own={false} title="Game Shelf" tags={[]} uploadMode="local" userId="u1" galleryPath="/perfil/ana/jogos" />);
    expect(screen.queryByRole('link', { name: /Ver todos/ })).toBeNull();
  });
});

const card = (name: string, position: number, extra: Partial<GalleryCard> = {}): GalleryCard => ({
  entryId: `g${position}`,
  name,
  platform: null,
  rating: null,
  position,
  addedAt: position,
  endedYear: null,
  endedMonth: null,
  tagIds: [],
  ...extra,
});
const cards = [
  card('Hades', 0, { endedYear: 2024, endedMonth: 5, tagIds: ['t1'], rating: 5 }),
  card('Elden Ring', 1, { endedYear: 2026, endedMonth: 3 }),
  card('Celeste', 2, { tagIds: ['t1'] }),
];
const gallery = (initialTagId = '') => (
  <ShelfGallery
    status="zerado"
    cards={cards}
    tags={[{ id: 't1', name: 'Favoritos', color: 'wine' }]}
    initialSort="ended-desc"
    initialTagId={initialTagId}
    profileName="Ana"
    profileHref="/perfil/ana"
  />
);
const order = () => within(screen.getByRole('list', { name: 'Zerado' })).getAllByRole('button').map((item) => item.textContent);

describe('galeria "Ver todos"', () => {
  it('abre pela data de zeramento, com volta ao perfil e o total', () => {
    render(gallery());
    expect(screen.getByRole('heading', { level: 1, name: /Zerado/ })).toHaveTextContent('3 jogos');
    expect(screen.getByRole('link', { name: 'Voltar ao perfil de Ana' })).toHaveAttribute('href', '/perfil/ana');
    expect(order()[0]).toContain('Elden Ring');
    expect(order()[0]).toContain('Zerado em mar/2026');
    expect(order()[2]).toContain('Celeste');
  });

  it('ordena, busca, filtra por coleção e troca para lista', async () => {
    const user = userEvent.setup();
    render(gallery());
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar por' }), 'Nome (A a Z)');
    expect(order().map((text) => text?.slice(0, 5))).toEqual(['Celes', 'Elden', 'Hades']);
    await user.type(screen.getByRole('searchbox', { name: 'Buscar pelo nome' }), 'had');
    expect(order()).toHaveLength(1);
    await user.clear(screen.getByRole('searchbox', { name: 'Buscar pelo nome' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por coleção' }), 'Favoritos');
    expect(order()).toHaveLength(2);
    await user.click(screen.getByRole('radio', { name: 'Lista' }));
    expect(screen.getAllByRole('list', { name: 'Coleções' }).length).toBeGreaterThan(0);
  });

  it('clicar num jogo abre a entrada (como no kanban) e a dona edita pelo perfil', async () => {
    const user = userEvent.setup();
    render(gallery());
    await user.click(within(screen.getByRole('list', { name: 'Zerado' })).getAllByRole('button')[0]);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Editar entrada' }));
    expect(push).toHaveBeenCalledWith('/perfil/ana?editar=g1');
  });

  it('o link do kanban já chega com a coleção filtrada; sem resultado explica', async () => {
    const user = userEvent.setup();
    render(gallery('t1'));
    expect(order()).toHaveLength(2);
    await user.type(screen.getByRole('searchbox', { name: 'Buscar pelo nome' }), 'zelda');
    expect(screen.getByText('Nenhum jogo encontrado.')).toBeInTheDocument();
  });
});
