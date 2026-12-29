/** Textos da retrospectiva (Figma: arquivo Feed, página "Retrospectiva"). */
export const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const games = (count: number) => (count === 1 ? '1 jogo' : `${count} jogos`);

export const retroMessages = {
  title: 'Retrospectiva 2026',

  bannerInviteTitle: 'O que você zerou em 2026?',
  bannerInvite: (complete: number, missing: number) => {
    if (missing === 0) return `${games(complete)} com os dados completos. Monte o seu top e baixe a imagem.`;
    if (complete === 0) return `Faltam dados em ${games(missing)} para montar o seu top.`;
    return `${complete === 1 ? '1 zerado já está completo' : `${complete} zerados já estão completos`}. Faltam dados em ${games(missing)}.`;
  },
  bannerEmpty: 'Conte quais jogos você zerou e monte sua retrospectiva.',
  bannerUpdate: 'Atualizar meus zerados',
  bannerReadyTitle: 'Sua retrospectiva está pronta',
  bannerReady: (count: number, top: number) =>
    count === 1 ? '1 jogo zerado em 2026. Baixe a imagem do seu jogo do ano.' : `${count} jogos zerados em 2026. Veja o seu Top ${top} e baixe a imagem.`,
  bannerSee: 'Ver minha retrospectiva',

  chooseTitle: 'Quais jogos você zerou em 2026?',
  chooseText: 'Coloque pelo menos 5 jogos para montar o seu Top 5.',
  searchLabel: 'Buscar jogo',
  searchPlaceholder: 'Digite o nome do jogo',
  chooseHint: 'Os jogos entram como Zerado no seu Game Shelf.',
  add: 'Adicionar',
  adding: 'Adicionando…',
  added: 'Na lista',
  otherYear: (year: number) => `Este jogo está como zerado em ${year} no seu Game Shelf, então fica de fora.`,
  inList: (count: number) => `${games(count)} na lista`,
  emptyTitle: 'Nenhum jogo ainda',
  emptyText: 'Busque pelo nome para começar.',
  remove: 'Remover',
  continueWith: (count: number) => (count === 0 ? 'Continuar' : `Continuar com ${games(count)}`),
  later: 'Fazer depois',

  step: (current: number, total: number) => `Jogo ${current} de ${total}`,
  missingBoth: 'Faltam a data e a nota',
  missingDate: 'Falta a data',
  missingRating: 'Falta a nota',
  complete: 'Confira e siga',
  when: 'Quando você zerou?',
  notThisYear: 'Não foi em 2026',
  rating: 'Sua nota',
  hours: 'Horas jogadas (opcional)',
  hoursHelp: 'Pode deixar em branco.',
  saveNext: 'Salvar e ir para o próximo',
  finish: 'Concluir',
  outTitle: 'Este jogo fica de fora',
  outText: 'A retrospectiva é só de 2026. Ele continua em Zerado no seu Game Shelf.',
  outAction: 'Seguir sem este jogo',
  detailError: {
    'not-found': 'Este jogo não está mais no seu Zerado.',
    'invalid-month': 'Escolha um mês que já chegou.',
    'invalid-rating': 'Dê uma nota de 1 a 5.',
    'invalid-hours': 'Use um número inteiro de horas, de 1 a 9999.',
    'end-before-start': 'O mês é anterior à data de início registrada neste jogo.',
  },

  orderTitle: (top: number) => (top === 1 ? 'Seu jogo de 2026' : `Qual foi o seu top de 2026?`),
  orderText: 'Arraste ou use as setas: quem manda é o seu gosto.',
  orderTie: (count: number, stars: number) => `${count} jogos levaram ${stars === 1 ? '1 estrela' : `${stars} estrelas`}. `,
  outOfTop: (top: number) => `Abaixo desta linha fica fora do Top ${top}`,
  duel: 'Desempatar em um duelo',
  confirmOrder: 'Confirmar ordem',
  duelStep: (current: number, total: number) => `Duelo ${current} de ${total}`,
  duelTitle: 'Qual marcou mais você?',
  duelText: (stars: number) => `Os dois levaram ${stars === 1 ? '1 estrela' : `${stars} estrelas`}. Toque em um.`,
  duelSkip: 'Pular o duelo',

  share: 'Compartilhar',
  download: 'Baixar imagem',
  adjust: 'Ajustar a ordem',
  editGames: 'Rever os jogos',
  drawing: 'Montando a imagem…',
  drawError: 'Não foi possível montar a imagem. Tente de novo.',
  retry: 'Tentar de novo',
  imageAlt: (names: string[]) => `Imagem da sua retrospectiva: ${names.map((name, index) => `${index + 1}º ${name}`).join(', ')}.`,
  unavailable: 'Não foi possível salvar agora. Tente de novo em instantes.',

  imageTitle: 'Meu 2026 em jogos',
  imageCount: (count: number) => (count === 1 ? 'jogo zerado' : 'jogos zerados'),
  imageHours: 'de jogo registradas',
  imageAverage: 'nota média',
};
