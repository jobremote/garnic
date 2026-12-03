// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostView } from '@/lib/feed/view';
import { Composer } from './Composer';
import { FeedList } from './FeedList';
import { FollowButton } from './FollowButton';
import { PostCard } from './PostCard';

const actions = vi.hoisted(() => ({
  createPostAction: vi.fn(),
  updatePostAction: vi.fn(),
  deletePostAction: vi.fn(),
  followAction: vi.fn(),
  loadMorePostsAction: vi.fn(),
}));
vi.mock('../actions', () => actions);

const commentActions = vi.hoisted(() => ({ setLikeAction: vi.fn() }));
vi.mock('../comment-actions', () => commentActions);

const reportActions = vi.hoisted(() => ({ reportAction: vi.fn() }));
vi.mock('../report-actions', () => reportActions);

const navigation = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));

const shelfActions = vi.hoisted(() => ({ searchGamesAction: vi.fn() }));
vi.mock('@/app/perfil/shelf-actions', () => shelfActions);

const upload = vi.hoisted(() => ({ uploadImage: vi.fn() }));
vi.mock('@/app/perfil/_components/upload-image', () => upload);

const post = (over: Partial<PostView> = {}): PostView => ({
  id: 'p1',
  authorName: 'Marina Rocha',
  username: 'marina',
  time: 'há 2 h',
  edited: false,
  body: 'Finalmente zerei.',
  spoiler: false,
  games: [],
  likeCount: 0,
  liked: false,
  commentCount: 0,
  own: false,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('post no feed', () => {
  it('mostra autor com link para o perfil, @usuário, tempo e texto', () => {
    render(<PostCard post={post()} viewerId="v" uploadMode="local" />);
    expect(screen.getByRole('link', { name: 'Marina Rocha' })).toHaveAttribute('href', '/perfil/marina');
    expect(screen.getByRole('link', { name: '@marina' })).toHaveAttribute('href', '/perfil/marina');
    expect(screen.getByText(/há 2 h/)).toBeInTheDocument();
    expect(screen.getByText('Finalmente zerei.')).toBeInTheDocument();
  });

  it('mostra "editado" só nos posts editados', () => {
    const { unmount } = render(<PostCard post={post()} viewerId="v" uploadMode="local" />);
    expect(screen.queryByText(/editado/)).toBeNull();
    unmount();
    render(<PostCard post={post({ edited: true })} viewerId="v" uploadMode="local" />);
    expect(screen.getByText(/· editado/)).toBeInTheDocument();
  });

  it('mostra o jogo marcado e, se o jogo está no Game Shelf de quem postou, o status', () => {
    const { unmount } = render(<PostCard post={post({ games: [{ igdbId: 1, name: 'Hollow Knight' }] })} viewerId="v" uploadMode="local" />);
    expect(screen.getByText('Hollow Knight')).toBeInTheDocument();
    expect(screen.queryByText('Zerado')).toBeNull();
    unmount();
    render(<PostCard post={post({ games: [{ igdbId: 1, name: 'Hollow Knight', status: 'zerado' }] })} viewerId="v" uploadMode="local" />);
    expect(screen.getByText('Zerado')).toBeInTheDocument();
  });

  it('com vários jogos, agrupa por status (Zerado, Jogando, Quero jogar, Parado, sem status), com o selo uma vez por linha', () => {
    render(
      <PostCard
        post={post({
          games: [
            { igdbId: 1, name: 'Balatro', status: 'quero-jogar' },
            { igdbId: 2, name: 'Vampire Survivors' },
            { igdbId: 3, name: 'Hollow Knight', status: 'zerado' },
            { igdbId: 4, name: 'Celeste', status: 'zerado' },
            { igdbId: 5, name: 'Hades', status: 'jogando' },
          ],
        })}
        viewerId="v"
        uploadMode="local"
      />,
    );
    const rows = screen.getAllByRole('group');
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual(['Zerado', 'Jogando', 'Quero jogar', null]);
    // Dentro da linha, na ordem escolhida; o selo aparece uma vez só.
    expect(within(rows[0]).getAllByText(/Hollow Knight|Celeste/).map((node) => node.textContent)).toEqual(['Hollow Knight', 'Celeste']);
    expect(within(rows[0]).getAllByText('Zerado')).toHaveLength(1);
    // A linha dos jogos fora do Game Shelf não tem selo.
    expect(within(rows[3]).getByText('Vampire Survivors')).toBeInTheDocument();
    expect(within(rows[3]).queryByText(/Zerado|Jogando|Quero jogar|Parado/)).toBeNull();
  });

  it('o jogo marcado fica depois do conteúdo (rodapé do post) e fora do aviso de spoiler', () => {
    render(<PostCard post={post({ spoiler: true, imageUrl: '/media/posts/x.png', games: [{ igdbId: 1, name: 'Hollow Knight', status: 'zerado' }] })} viewerId="v" uploadMode="local" />);
    const article = screen.getByRole('article');
    const body = within(article).getByText('Finalmente zerei.');
    const tag = within(article).getByText('Hollow Knight');
    // depois do texto e da imagem...
    expect(body.compareDocumentPosition(tag) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(article).getByAltText('Imagem do post').compareDocumentPosition(tag) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // ...e fora do aviso: o aviso cobre o texto, não o nome do jogo nem o status.
    expect(within(article).getByText('Contém spoiler')).toBeInTheDocument();
    expect(body.closest('.nds-spoiler')).not.toBeNull();
    expect(tag.closest('.nds-spoiler')).toBeNull();
    expect(within(article).getByText('Zerado').closest('.nds-spoiler')).toBeNull();
  });

  it('com spoiler, esconde o texto atrás de um aviso com botão Mostrar', async () => {
    const user = userEvent.setup();
    render(<PostCard post={post({ spoiler: true })} viewerId="v" uploadMode="local" />);
    expect(screen.getByText('Contém spoiler')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar' }));
    expect(screen.queryByText('Contém spoiler')).toBeNull();
    expect(screen.getByText('Finalmente zerei.')).toBeInTheDocument();
  });

  it('só quem postou edita e exclui; os outros só denunciam', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PostCard post={post()} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    expect(screen.getByRole('menuitem', { name: 'Denunciar' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Excluir' })).toBeNull();
    unmount();
    render(<PostCard post={post({ own: true, edit: { imageRef: null } })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Denunciar' })).toBeNull();
  });

  it('excluir pede confirmação e só chama o servidor depois dela', async () => {
    const user = userEvent.setup();
    actions.deletePostAction.mockResolvedValue({ ok: true });
    render(<PostCard post={post({ own: true, edit: { imageRef: null } })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    await user.click(screen.getByRole('menuitem', { name: 'Excluir' }));
    const dialog = await screen.findByRole('dialog', { name: 'Excluir este post?' });
    expect(actions.deletePostAction).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }));
    expect(actions.deletePostAction).toHaveBeenCalledWith('p1');
  });

  it('editar abre a janela com o texto atual e salva só o que mudou', async () => {
    const user = userEvent.setup();
    actions.updatePostAction.mockResolvedValue({ ok: true });
    render(<PostCard post={post({ own: true, edit: { imageRef: null } })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar post' });
    const field = within(dialog).getByRole('textbox', { name: 'Escrever um post' });
    expect(field).toHaveValue('Finalmente zerei.');
    await user.type(field, ' Muito bom.');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    // Sem `imageRef` e sem `igdbIds`: o servidor mantém a imagem e os jogos como estão.
    expect(actions.updatePostAction).toHaveBeenCalledWith('p1', { body: 'Finalmente zerei. Muito bom.', spoiler: false });
  });

  it('a janela de edição mostra o erro do servidor e continua aberta', async () => {
    const user = userEvent.setup();
    actions.updatePostAction.mockResolvedValue({ ok: false, error: 'not-found' });
    render(<PostCard post={post({ own: true, edit: { imageRef: null } })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar post' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Escrever um post' }), '!');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Não encontramos esse post');
  });
});

describe('criar post', () => {
  const composer = () => <Composer userId="u1" name="Ana Souza" uploadMode="local" />;
  const publish = () => screen.getByRole('button', { name: 'Publicar' });

  it('Publicar só habilita com texto ou imagem; marcar o jogo sozinho não basta', async () => {
    const user = userEvent.setup();
    shelfActions.searchGamesAction.mockResolvedValue({ ok: true, results: [{ igdbId: 7, name: 'Celeste', detail: '2018 · PC' }] });
    render(composer());
    expect(publish()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Marcar jogo' }));
    const dialog = await screen.findByRole('dialog', { name: 'Marcar um jogo' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Buscar jogo' }), 'cel');
    await user.click(await within(dialog).findByRole('button', { name: 'Marcar Celeste' }, { timeout: 3000 }));
    // O botão dá o mesmo resultado do "@": o nome entra no texto e o jogo na lista de marcados.
    expect(screen.getByRole('textbox', { name: 'Escrever um post' })).toHaveValue('@Celeste ');
    expect(screen.getByRole('button', { name: /Remover jogo marcado: Celeste/ })).toBeInTheDocument();
    expect(screen.getByText('1/10 jogos')).toBeInTheDocument();
    // Só marcar o jogo não basta: o "@Nome" não conta como texto.
    expect(publish()).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: 'Escrever um post' }), 'Joguei hoje');
    expect(publish()).toBeEnabled();
  });

  it('publica com texto, jogo e spoiler e limpa o campo', async () => {
    const user = userEvent.setup();
    actions.createPostAction.mockResolvedValue({ ok: true });
    shelfActions.searchGamesAction.mockResolvedValue({ ok: true, results: [{ igdbId: 7, name: 'Celeste', detail: '2018 · PC' }] });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' });
    await user.type(field, 'Que jogo!');
    await user.click(screen.getByRole('button', { name: 'Marcar jogo' }));
    const dialog = await screen.findByRole('dialog', { name: 'Marcar um jogo' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Buscar jogo' }), 'cel');
    await user.click(await within(dialog).findByRole('button', { name: 'Marcar Celeste' }, { timeout: 3000 }));
    await user.click(screen.getByRole('switch', { name: 'Contém spoiler' }));
    await user.click(publish());
    expect(actions.createPostAction).toHaveBeenCalledWith({ body: 'Que jogo! @Celeste ', imageRef: null, spoiler: true, igdbIds: [7] });
    await waitFor(() => expect(field).toHaveValue(''));
    expect(await screen.findByText('Post publicado.')).toBeInTheDocument();
    expect(screen.queryByText('1/10 jogos')).toBeNull();
  });

  it('digitar "@" abre a lista de sugestões; Enter escolhe, põe "@Nome" no texto e marca o jogo', async () => {
    const user = userEvent.setup();
    actions.createPostAction.mockResolvedValue({ ok: true });
    shelfActions.searchGamesAction.mockResolvedValue({
      ok: true,
      results: [
        { igdbId: 7, name: 'Celeste', detail: '2018 · PC' },
        { igdbId: 8, name: 'Celeste Classic', detail: '2015 · PC' },
      ],
    });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' });
    await user.type(field, 'Zerei o @cel');
    const list = await screen.findByRole('listbox', { name: 'Sugestões de jogos' }, { timeout: 3000 });
    expect(within(list).getAllByRole('option')).toHaveLength(2);
    expect(shelfActions.searchGamesAction).toHaveBeenCalledWith('cel');
    // Seta para baixo escolhe a segunda; Enter confirma.
    await user.keyboard('{ArrowDown}{Enter}');
    expect(field).toHaveValue('Zerei o @Celeste Classic ');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByText('1/10 jogos')).toBeInTheDocument();
    await user.type(field, 'e adorei');
    await user.click(publish());
    expect(actions.createPostAction).toHaveBeenCalledWith({ body: 'Zerei o @Celeste Classic e adorei', imageRef: null, spoiler: false, igdbIds: [8] });
  });

  it('escolher no meio do texto põe o cursor logo depois do "@Nome", e o que se digita em seguida fica em ordem', async () => {
    const user = userEvent.setup();
    shelfActions.searchGamesAction.mockResolvedValue({ ok: true, results: [{ igdbId: 7, name: 'Celeste', detail: '2018 · PC' }] });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' }) as HTMLTextAreaElement;
    await user.type(field, 'Zerei  ontem');
    // Cursor entre os dois espaços, e o "@" digitado ali.
    await user.type(field, '@cel', { initialSelectionStart: 6, initialSelectionEnd: 6 });
    await screen.findByRole('listbox', { name: 'Sugestões de jogos' }, { timeout: 3000 });
    // Quadro da tela lento (como numa máquina carregada): nada do cursor pode depender dele.
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => window.setTimeout(() => callback(performance.now()), 50));
    await user.keyboard('{Enter}');
    // Já havia espaço depois: o nome entra sem outro espaço, e o cursor fica logo depois dele.
    expect(field).toHaveValue('Zerei @Celeste ontem');
    expect(field.selectionStart).toBe('Zerei @Celeste'.length);
    // Sem esperar nada: as teclas seguintes entram no cursor, não depois de um reposicionamento atrasado.
    await user.keyboard(' de novo');
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(field).toHaveValue('Zerei @Celeste de novo ontem');
    expect(field.selectionStart).toBe('Zerei @Celeste de novo'.length);
    frame.mockRestore();
  });

  it('Esc fecha a lista sem marcar nada; apagar o "@Nome" do texto tira o jogo da lista', async () => {
    const user = userEvent.setup();
    shelfActions.searchGamesAction.mockResolvedValue({ ok: true, results: [{ igdbId: 7, name: 'Celeste', detail: '2018 · PC' }] });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' });
    await user.type(field, '@cel');
    await screen.findByRole('listbox', { name: 'Sugestões de jogos' }, { timeout: 3000 });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByText('1/10 jogos')).toBeNull();

    await user.clear(field);
    await user.type(field, '@cel');
    await user.click(await screen.findByRole('option', { name: /Celeste/ }, { timeout: 3000 }));
    expect(field).toHaveValue('@Celeste ');
    expect(screen.getByText('1/10 jogos')).toBeInTheDocument();
    // Apagar o nome do texto tira o jogo da lista.
    await user.type(field, '{Backspace}{Backspace}');
    expect(screen.queryByText('1/10 jogos')).toBeNull();
  });

  it('remover a etiqueta tira o jogo da lista; o texto fica como está', async () => {
    const user = userEvent.setup();
    shelfActions.searchGamesAction.mockResolvedValue({ ok: true, results: [{ igdbId: 7, name: 'Celeste', detail: '2018 · PC' }] });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' });
    await user.type(field, '@cel');
    await user.click(await screen.findByRole('option', { name: /Celeste/ }, { timeout: 3000 }));
    await user.click(screen.getByRole('button', { name: /Remover jogo marcado: Celeste/ }));
    expect(screen.queryByText('1/10 jogos')).toBeNull();
    expect(field).toHaveValue('@Celeste ');
  });

  it('só com imagem também publica (texto ou imagem)', async () => {
    const user = userEvent.setup();
    actions.createPostAction.mockResolvedValue({ ok: true });
    upload.uploadImage.mockResolvedValue('posts/abc.png');
    const { container } = render(composer());
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    await user.upload(container.querySelector('input[type=file]') as HTMLInputElement, file);
    await waitFor(() => expect(publish()).toBeEnabled());
    expect(upload.uploadImage).toHaveBeenCalledWith('local', 'post', file, 'u1');
    await user.click(publish());
    expect(actions.createPostAction).toHaveBeenCalledWith({ body: '', imageRef: 'posts/abc.png', spoiler: false, igdbIds: [] });
  });

  it('recusa arquivo que não é imagem e arquivo pesado, sem enviar', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = render(composer());
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    await user.upload(input, new File(['x'], 'nota.txt', { type: 'text/plain' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('JPG, PNG ou WebP');
    const big = new File([new Uint8Array(6 * 1024 * 1024)], 'grande.png', { type: 'image/png' });
    await user.upload(input, big);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('passou de 5 MB'));
    expect(upload.uploadImage).not.toHaveBeenCalled();
  });

  it('mostra o erro do servidor e mantém o que a pessoa escreveu', async () => {
    const user = userEvent.setup();
    actions.createPostAction.mockResolvedValue({ ok: false, error: 'game-unavailable' });
    render(composer());
    const field = screen.getByRole('textbox', { name: 'Escrever um post' });
    await user.type(field, 'Meu texto');
    await user.click(publish());
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(field).toHaveValue('Meu texto');
  });

  it('o contador mostra o limite de 1.500 caracteres', () => {
    render(composer());
    expect(screen.getByText('0/1500')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Escrever um post' })).toHaveAttribute('maxlength', '1500');
  });
});

describe('seguir', () => {
  it('segue na hora e volta atrás se o servidor falhar', async () => {
    const user = userEvent.setup();
    actions.followAction.mockResolvedValueOnce({ ok: false });
    render(<FollowButton userId="u2" name="Marina" initialFollowing={false} />);
    await user.click(screen.getByRole('button', { name: 'Seguir: Marina' }));
    expect(actions.followAction).toHaveBeenCalledWith('u2', true);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seguir: Marina' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('alterna entre Seguir e Seguindo', async () => {
    const user = userEvent.setup();
    actions.followAction.mockResolvedValue({ ok: true });
    render(<FollowButton userId="u2" name="Marina" initialFollowing={false} />);
    await user.click(screen.getByRole('button', { name: 'Seguir: Marina' }));
    const following = await screen.findByRole('button', { name: 'Deixar de seguir: Marina' });
    expect(following).toHaveTextContent('Seguindo');
    expect(following).toHaveAttribute('aria-pressed', 'true');
    await user.click(following);
    expect(actions.followAction).toHaveBeenLastCalledWith('u2', false);
    expect(await screen.findByRole('button', { name: 'Seguir: Marina' })).toBeInTheDocument();
  });
});

describe('lista do feed', () => {
  const scope = { kind: 'following' } as const;

  it('"Ver mais" acrescenta a próxima página sem repetir posts e some no fim', async () => {
    const user = userEvent.setup();
    actions.loadMorePostsAction.mockResolvedValue({ ok: true, posts: [post({ id: 'p2', body: 'Mais antigo' }), post({ id: 'p1' })], next: null });
    render(<FeedList initial={[post()]} next="cursor-1" scope={scope} viewerId="v" uploadMode="local" label="Seguindo" />);
    await user.click(screen.getByRole('button', { name: 'Ver mais' }));
    expect(actions.loadMorePostsAction).toHaveBeenCalledWith(scope, 'cursor-1');
    expect(await screen.findByText('Mais antigo')).toBeInTheDocument();
    expect(screen.getAllByText('Finalmente zerei.')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Ver mais' })).toBeNull();
  });

  it('sem próxima página não mostra "Ver mais"; com falha avisa e permite tentar de novo', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<FeedList initial={[post()]} next={null} scope={scope} viewerId="v" uploadMode="local" label="Seguindo" />);
    expect(screen.queryByRole('button', { name: 'Ver mais' })).toBeNull();
    unmount();
    actions.loadMorePostsAction.mockResolvedValue({ ok: false });
    render(<FeedList initial={[post()]} next="c" scope={scope} viewerId="v" uploadMode="local" label="Seguindo" />);
    await user.click(screen.getByRole('button', { name: 'Ver mais' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar mais posts');
    expect(screen.getByRole('button', { name: 'Ver mais' })).toBeEnabled();
  });
});

describe('rolagem infinita', () => {
  it('carrega a próxima página quando o fim da lista chega perto da tela, sem botão', async () => {
    let trigger: () => void = () => {};
    class FakeObserver {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        trigger = () => callback([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    try {
      actions.loadMorePostsAction.mockResolvedValue({ ok: true, posts: [post({ id: 'p2', body: 'Mais antigo' })], next: null });
      render(<FeedList initial={[post()]} next="cursor-1" scope={{ kind: 'following' }} viewerId="v" uploadMode="local" label="Seguindo" />);
      expect(screen.queryByRole('button', { name: 'Ver mais' })).toBeNull();
      act(() => trigger());
      expect(await screen.findByText('Mais antigo')).toBeInTheDocument();
      expect(actions.loadMorePostsAction).toHaveBeenCalledWith({ kind: 'following' }, 'cursor-1');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('curtir e comentar no post', () => {
  it('mostra os contadores e leva "Comentar" para a página do post', async () => {
    const user = userEvent.setup();
    render(<PostCard post={post({ likeCount: 12, commentCount: 3 })} viewerId="v" uploadMode="local" />);
    expect(screen.getByRole('button', { name: 'Curtir' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Comentar' }));
    expect(navigation.push).toHaveBeenCalledWith('/post/p1#comentar');
  });

  it('o horário do post é um link para a página dele', () => {
    render(<PostCard post={post()} viewerId="v" uploadMode="local" />);
    expect(screen.getByRole('link', { name: 'há 2 h' })).toHaveAttribute('href', '/post/p1');
  });

  it('curtir muda na hora, usa o contador do servidor e descurtir volta', async () => {
    const user = userEvent.setup();
    commentActions.setLikeAction.mockResolvedValueOnce({ ok: true, liked: true, count: 6 }).mockResolvedValueOnce({ ok: true, liked: false, count: 5 });
    render(<PostCard post={post({ likeCount: 5 })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Curtir' }));
    await waitFor(() => expect(screen.getByText('6')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Curtir' })).toHaveAttribute('aria-pressed', 'true');
    expect(commentActions.setLikeAction).toHaveBeenLastCalledWith('post', 'p1', true);
    await user.click(screen.getByRole('button', { name: 'Curtir' }));
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument());
    expect(commentActions.setLikeAction).toHaveBeenLastCalledWith('post', 'p1', false);
  });

  it('se o servidor não aceitar a curtida, volta ao que era', async () => {
    const user = userEvent.setup();
    commentActions.setLikeAction.mockResolvedValueOnce({ ok: false });
    render(<PostCard post={post({ likeCount: 5 })} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Curtir' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Curtir' })).toHaveAttribute('aria-pressed', 'false'));
    expect(screen.getByText('5')).toBeInTheDocument();
  });
});

describe('denunciar', () => {
  async function openReport(user: ReturnType<typeof userEvent.setup>) {
    render(<PostCard post={post()} viewerId="v" uploadMode="local" />);
    await user.click(screen.getByRole('button', { name: 'Mais opções' }));
    await user.click(screen.getByRole('menuitem', { name: 'Denunciar' }));
    return screen.findByRole('dialog');
  }

  it('abre a denúncia com os 4 motivos e o campo de detalhes opcional', async () => {
    const user = userEvent.setup();
    const dialog = await openReport(user);
    expect(within(dialog).getByText('Denunciar post')).toBeInTheDocument();
    expect(within(dialog).getAllByRole('radio').map((radio) => radio.parentElement?.textContent)).toEqual(['Conteúdo inadequado', 'Spam', 'Spoiler sem aviso', 'Outro motivo']);
    expect(within(dialog).getByLabelText('Detalhes (opcional)')).toBeInTheDocument();
    expect(reportActions.reportAction).not.toHaveBeenCalled();
  });

  it('enviar sem motivo mostra o erro e não fecha', async () => {
    const user = userEvent.setup();
    reportActions.reportAction.mockResolvedValue({ ok: false, error: 'invalid', errors: { reason: 'invalid-reason' } });
    const dialog = await openReport(user);
    await user.click(within(dialog).getByRole('button', { name: 'Enviar denúncia' }));
    expect(await within(dialog).findByText('Escolha um motivo.')).toBeInTheDocument();
  });

  it('envia motivo e detalhes e confirma com o aviso "Denúncia enviada"', async () => {
    const user = userEvent.setup();
    reportActions.reportAction.mockResolvedValue({ ok: true, alreadyReported: false });
    const dialog = await openReport(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Spam' }));
    await user.type(within(dialog).getByLabelText('Detalhes (opcional)'), 'Vende coisa');
    await user.click(within(dialog).getByRole('button', { name: 'Enviar denúncia' }));
    await waitFor(() => expect(reportActions.reportAction).toHaveBeenCalledWith('post', 'p1', 'spam', 'Vende coisa'));
    expect(await screen.findByText('Denúncia enviada. Obrigado, vamos analisar.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('se já denunciou, avisa em vez de duplicar', async () => {
    const user = userEvent.setup();
    reportActions.reportAction.mockResolvedValue({ ok: true, alreadyReported: true });
    const dialog = await openReport(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Outro motivo' }));
    await user.click(within(dialog).getByRole('button', { name: 'Enviar denúncia' }));
    expect(await screen.findByText('Você já denunciou este post.')).toBeInTheDocument();
  });

  it('falha no servidor mostra a mensagem e deixa tentar de novo', async () => {
    const user = userEvent.setup();
    reportActions.reportAction.mockResolvedValue({ ok: false, error: 'own-content' });
    const dialog = await openReport(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Spam' }));
    await user.click(within(dialog).getByRole('button', { name: 'Enviar denúncia' }));
    expect(await within(dialog).findByText('Não foi possível enviar a denúncia. Tente de novo.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Enviar denúncia' })).toBeEnabled();
  });

  it('Cancelar fecha sem enviar', async () => {
    const user = userEvent.setup();
    const dialog = await openReport(user);
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(reportActions.reportAction).not.toHaveBeenCalled();
  });
});
