// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileTabBar } from '@/app/_components/AppNav';
import { SearchBox } from './SearchBox';
import { SearchView } from './SearchView';

const actions = vi.hoisted(() => ({ searchAction: vi.fn(), morePeopleAction: vi.fn(), moreGamesAction: vi.fn(), openGameAction: vi.fn() }));
vi.mock('../actions', () => actions);
const feed = vi.hoisted(() => ({ followAction: vi.fn() }));
vi.mock('@/app/feed/actions', () => feed);
vi.mock('@/app/(auth)/actions', () => ({ logoutAction: vi.fn() }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const person = (over: Record<string, unknown> = {}) => ({ id: 'p1', name: 'Marina Rocha', username: 'marina', following: false, self: false, ...over });
const known = { igdbId: 1, name: 'Celeste', detail: '2018 · PC', href: '/jogo/celeste' };
const unknown = { igdbId: 2, name: 'Celeste 64', detail: '2024 · PC' };
const done = (over: Record<string, unknown> = {}) => ({ ok: true, people: { people: [person()], next: null }, games: { games: [known, unknown], next: null }, ...over });

beforeEach(() => {
  vi.clearAllMocks();
  actions.searchAction.mockResolvedValue(done());
});

describe('campo da barra', () => {
  it('pede 2 letras, depois mostra pessoas e jogos e leva a todos os resultados', async () => {
    const user = userEvent.setup();
    render(<SearchBox />);
    const field = screen.getByRole('searchbox', { name: 'Buscar jogos e pessoas' });
    await user.type(field, 'c');
    expect(screen.getByRole('status')).toHaveTextContent('Digite pelo menos 2 letras.');
    expect(actions.searchAction).not.toHaveBeenCalled();
    await user.type(field, 'el');
    const panel = await screen.findByRole('group', { name: 'Prévia da busca' });
    expect(await within(panel).findByRole('region', { name: 'Pessoas' })).toBeInTheDocument();
    expect(actions.searchAction).toHaveBeenLastCalledWith('cel', 'preview');
    expect(within(panel).getByRole('link', { name: /Celeste2018/ })).toHaveAttribute('href', '/jogo/celeste');
    await user.click(within(panel).getByRole('button', { name: 'Ver todos os resultados' }));
    expect(router.push).toHaveBeenCalledWith('/buscar?q=cel');
    expect(screen.queryByRole('group', { name: 'Prévia da busca' })).toBeNull();
  });

  it('Enter abre a página de resultados', async () => {
    const user = userEvent.setup();
    render(<SearchBox />);
    await user.type(screen.getByRole('searchbox'), 'mega man{Enter}');
    expect(router.push).toHaveBeenCalledWith('/buscar?q=mega%20man');
  });

  it('jogo de fora do Garnic é guardado ao clicar e a página abre', async () => {
    const user = userEvent.setup();
    actions.openGameAction.mockResolvedValue({ ok: true, href: '/jogo/celeste-64' });
    render(<SearchBox />);
    await user.type(screen.getByRole('searchbox'), 'celeste');
    await user.click(await screen.findByRole('button', { name: /Celeste 64/ }));
    expect(actions.openGameAction).toHaveBeenCalledWith(2);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/jogo/celeste-64'));
  });

  it('segue direto no resultado', async () => {
    const user = userEvent.setup();
    feed.followAction.mockResolvedValue({ ok: true });
    render(<SearchBox />);
    await user.type(screen.getByRole('searchbox'), 'marina');
    await user.click(await screen.findByRole('button', { name: 'Seguir: Marina Rocha' }));
    expect(feed.followAction).toHaveBeenCalledWith('p1', true);
    expect(screen.getByRole('group', { name: 'Prévia da busca' })).toBeInTheDocument();
  });

  it('sem resultado, avisa', async () => {
    const user = userEvent.setup();
    actions.searchAction.mockResolvedValue(done({ people: { people: [], next: null }, games: { games: [], next: null } }));
    render(<SearchBox />);
    await user.type(screen.getByRole('searchbox'), 'zzzz');
    expect(await screen.findByText('Nenhum resultado para “zzzz”. Confira a escrita ou tente outro nome.')).toBeInTheDocument();
  });
});

describe('página /buscar', () => {
  it('mostra os resultados do endereço, com "Ver mais" em cada seção', async () => {
    const user = userEvent.setup();
    actions.searchAction.mockResolvedValue(done({ people: { people: [person()], next: 20 }, games: { games: [known], next: 20 } }));
    actions.morePeopleAction.mockResolvedValue({ ok: true, people: [person({ id: 'p2', name: 'Mario', username: 'mario', self: true })], next: null });
    actions.moreGamesAction.mockResolvedValue({ ok: false });
    render(<SearchView query="ma" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Resultados para “ma”');
    await user.click(await screen.findByRole('button', { name: 'Ver mais pessoas' }));
    expect(actions.searchAction).toHaveBeenCalledWith('ma', 'page');
    expect(actions.morePeopleAction).toHaveBeenCalledWith('ma', 20);
    expect(await screen.findByText('@mario')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Seguir: Mario' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver mais pessoas' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Ver mais jogos' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A busca falhou.');
    expect(screen.getByRole('button', { name: 'Ver mais jogos' })).toBeEnabled();
  });

  it('digitando na página, o texto vai para o endereço', async () => {
    const user = userEvent.setup();
    const replace = vi.spyOn(window.history, 'replaceState');
    render(<SearchView query="" />);
    expect(screen.getByText('Digite pelo menos 2 letras.')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'ce');
    expect(replace).toHaveBeenLastCalledWith(null, '', '/buscar?q=ce');
    expect(await screen.findByRole('region', { name: 'Jogos' })).toBeInTheDocument();
  });

  it('sem nada e com a busca de jogos fora do ar', async () => {
    actions.searchAction.mockResolvedValue(done({ games: null }));
    const { unmount } = render(<SearchView query="ma" />);
    expect(await screen.findByText('A busca de jogos está fora do ar agora. Tente de novo em instantes.')).toBeInTheDocument();
    unmount();
    actions.searchAction.mockResolvedValue(done({ people: { people: [], next: null }, games: { games: [], next: null } }));
    render(<SearchView query="zzzz" />);
    expect(await screen.findByText('Nenhum resultado para “zzzz”')).toBeInTheDocument();
    expect(screen.getByText('Confira a escrita ou tente outro nome.')).toBeInTheDocument();
  });
});

describe('barra inferior', () => {
  it('tem Início, Buscar, Notificações e Perfil, nessa ordem', () => {
    render(<MobileTabBar current="buscar" unread={0} username="leo" />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Início', 'Buscar', 'Notificações', 'Perfil']);
    expect(links[1]).toHaveAttribute('href', '/buscar');
    expect(links[1]).toHaveAttribute('aria-current', 'page');
  });
});
