/** Textos da navegação e das notificações (decisão de 30/11/2026). Marcados com `// novo` os que ainda não estão no Figma. */

export const navMessages = {
  search: 'Buscar',
  navLabel: 'Navegação principal',
  brandLabel: 'Garnic, ir para o início',
  home: 'Início',
  notifications: 'Notificações',
  notificationsWithCount: (count: number) => (count === 0 ? 'Notificações' : `Notificações, ${count} não ${count === 1 ? 'lida' : 'lidas'}`),
  unreadCount: (count: number) => `${count} não ${count === 1 ? 'lida' : 'lidas'}`,
  profile: 'Perfil',
  accountMenu: 'Menu da conta',
  myProfile: 'Meu perfil',
  logout: 'Sair',
} as const;

export const notificationMessages = {
  title: 'Notificações',
  empty: 'Nenhuma notificação ainda.',
  emptyText: 'Quando alguém curtir ou comentar seus posts, responder seus comentários ou seguir você, aparece aqui.',
  window: 'Mostramos os avisos dos últimos 30 dias.',
  unread: 'Não lida',
  /** A frase vem em partes para o nome ficar em destaque. */
  postLike: (others: number) =>
    others === 0 ? ' curtiu seu post' : ` e mais ${others === 1 ? '1 pessoa' : `${others} pessoas`} curtiram seu post`,
  postComment: ' comentou no seu post',
  commentReply: ' respondeu ao seu comentário',
  follow: ' começou a seguir você',
} as const;
