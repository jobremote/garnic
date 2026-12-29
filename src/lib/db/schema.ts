import { sql } from 'drizzle-orm';
import { boolean, check, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });

/**
 * Usuário. `email` e `username` são guardados em minúsculas (a normalização é feita antes de gravar).
 * Conta só vira usável quando `emailVerifiedAt` está preenchido; contas não validadas são excluídas após 24 h.
 */
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    username: text('username').notNull(),
    email: text('email').notNull(),
    /** Nulo para contas criadas só com Google (entrega futura). */
    passwordHash: text('password_hash'),
    emailVerifiedAt: instant('email_verified_at'),
    /** Última troca de @usuário: a troca só é permitida uma vez a cada 30 dias. */
    usernameChangedAt: instant('username_changed_at'),
    /** Bio do perfil: só texto, até 160 caracteres. */
    bio: text('bio'),
    /** Chave da imagem de avatar no armazenamento (`avatars/<uuid>.jpg`). Nulo: avatar com a inicial do nome. */
    avatarKey: text('avatar_key'),
    /** Chave da imagem de capa no armazenamento (`covers/<uuid>.jpg`). Nulo: capa de cor sólida. */
    coverKey: text('cover_key'),
    /** Enquadramento vertical da capa, de 0 (topo) a 100 (base). 50 = centro. */
    coverPosition: smallint('cover_position').notNull().default(50),
    termsAcceptedAt: instant('terms_accepted_at').notNull(),
    /**
     * Data de nascimento ("AAAA-MM-DD"), só para confirmar a idade mínima de 16 anos (ECA Digital, art. 24). Privada:
     * nunca aparece no perfil. Nulo nas contas criadas antes de 27/11/2026, que informam no próximo acesso.
     */
    birthDate: date('birth_date', { mode: 'string' }),
    /** Última vez que a pessoa abriu as notificações: o que aconteceu depois disso conta como não lido (decisão de 30/11/2026). */
    notificationsSeenAt: instant('notifications_seen_at'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_username_key').on(table.username),
    uniqueIndex('users_email_key').on(table.email),
    index('users_unverified_created_idx').on(table.emailVerifiedAt, table.createdAt),
  ],
);

/**
 * Histórico interno de nome e @usuário (decisão de 10/11/2026). Uma linha por troca, mais uma linha inicial no
 * cadastro (`oldValue` nulo). Não aparece em nenhuma tela: serve à moderação e à regra de uma troca de nome a cada
 * 60 dias (a última troca vem daqui). Sai junto com a conta (cascata) até a política de retenção ser definida.
 */
export const profileNameChanges = pgTable(
  'profile_name_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** `name` ou `username`. */
    field: text('field').notNull(),
    oldValue: text('old_value'),
    newValue: text('new_value').notNull(),
    changedAt: instant('changed_at').notNull().defaultNow(),
  },
  (table) => [index('profile_name_changes_user_field_idx').on(table.userId, table.field, table.changedAt)],
);

/**
 * Código de validação do e-mail: 6 dígitos, 10 minutos, uso único.
 * Só o hash (HMAC) é guardado. 5 tentativas erradas invalidam o código.
 */
export const emailVerificationCodes = pgTable(
  'email_verification_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    usedAt: instant('used_at'),
    invalidatedAt: instant('invalidated_at'),
    /** `attempts` (5 erros) ou `replaced` (um código novo foi pedido). */
    invalidatedReason: text('invalidated_reason'),
  },
  (table) => [index('email_verification_codes_user_created_idx').on(table.userId, table.createdAt)],
);

/**
 * Link de recuperar senha: token aleatório de uso único, 30 minutos. O e-mail leva o token; aqui fica só o hash dele.
 * Um pedido novo invalida o anterior (`invalidatedReason = replaced`); usar o link marca `usedAt`.
 */
export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    usedAt: instant('used_at'),
    invalidatedAt: instant('invalidated_at'),
    invalidatedReason: text('invalidated_reason'),
  },
  (table) => [
    uniqueIndex('password_reset_tokens_hash_key').on(table.tokenHash),
    index('password_reset_tokens_user_created_idx').on(table.userId, table.createdAt),
  ],
);

/**
 * Contas de login externas (Google). Uma conta do Google (`provider_account_id` = o `sub` dela) pertence a um só
 * usuário; um usuário pode entrar por Google e por e-mail e senha.
 */
export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('oauth_accounts_provider_account_key').on(table.provider, table.providerAccountId),
    index('oauth_accounts_user_idx').on(table.userId),
  ],
);

/** Sessão de login. O cookie leva um token aleatório; aqui fica só o hash dele. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [index('sessions_user_idx').on(table.userId)],
);

/** Caixa de saída de desenvolvimento: guarda os e-mails que, em produção, seriam enviados. Só é gravada fora de produção. */
export const devEmails = pgTable('dev_emails', {
  id: uuid('id').primaryKey().defaultRandom(),
  toEmail: text('to_email').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  createdAt: instant('created_at').notNull().defaultNow(),
});

/**
 * Jogo conhecido pelo Garnic: cópia local dos dados do IGDB, criada na primeira vez que alguém adiciona o jogo.
 * `igdbId` identifica o jogo no IGDB. A capa é só o `image_id` do IGDB (a URL é montada na hora, em `src/lib/igdb`).
 */
export const games = pgTable(
  'games',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    igdbId: integer('igdb_id').notNull(),
    name: text('name').notNull(),
    slug: text('slug'),
    coverImageId: text('cover_image_id'),
    /** Data do primeiro lançamento (o IGDB manda um Unix timestamp). */
    releasedAt: instant('released_at'),
    /** Nomes das plataformas em que o jogo saiu. */
    platforms: text('platforms').array().notNull().default([]),
    /**
     * Detalhes da página do jogo (entrega 4), buscados no IGDB na primeira visita e renovados de tempos em tempos
     * (`detailsFetchedAt`). Nulo em `detailsFetchedAt`: ainda não buscados.
     */
    summary: text('summary'),
    /** Resumo traduzido para o português (DeepL). Nulo: ainda não traduzido (a página mostra o original). */
    summaryPt: text('summary_pt'),
    /** Gêneros, como vêm do IGDB (em inglês, decisão de 27/11/2026). */
    genres: text('genres').array().notNull().default([]),
    developers: text('developers').array().notNull().default([]),
    publishers: text('publishers').array().notNull().default([]),
    /** Imagem de fundo do cabeçalho: uma arte oficial do IGDB ou, sem arte, uma screenshot oficial. */
    backdropImageId: text('backdrop_image_id'),
    /** Estimativas de tempo do IGDB, em minutos (cada uma pode faltar). */
    timeHastily: integer('time_hastily'),
    timeNormally: integer('time_normally'),
    timeCompletely: integer('time_completely'),
    detailsFetchedAt: instant('details_fetched_at'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('games_igdb_id_key').on(table.igdbId), index('games_slug_idx').on(table.slug)],
);

/**
 * Entrada da Game Shelf: um jogo na estante de uma pessoa. Uma entrada por jogo por usuário (rejogo é da v2).
 * `status` é um de `quero-jogar`, `parado`, `jogando`, `zerado` (ver `src/lib/shelf/status.ts`).
 * `statusChangedAt` marca a última mudança de coluna: ordena os cards (mais recente primeiro) e, em Zerado, é a data
 * de conclusão (informativa; o contador "Zerados" do perfil conta o total, sem recorte por ano).
 */
export const shelfEntries = pgTable(
  'shelf_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    status: text('status').notNull(),
    statusChangedAt: instant('status_changed_at').notNull().defaultNow(),
    /**
     * Ordem do card dentro da coluna (menor = mais acima). É da pessoa e quem visita o perfil vê a mesma ordem. Jogo novo
     * e jogo que muda de coluna entram no topo (menor valor da coluna menos um passo). Ver src/lib/shelf/order.ts.
     */
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: instant('created_at').notNull().defaultNow(),
    /** Plataforma em que a pessoa jogou: um dos nomes de `games.platforms`. Opcional. */
    platform: text('platform'),
    /** Nota de 1 a 5, inteira. Opcional, em qualquer status. */
    rating: smallint('rating'),
    review: text('review'),
    reviewSpoiler: boolean('review_spoiler').notNull().default(false),
    /** Início e fim da jogatina, em mês/ano. Cada par vem completo ou vazio; fim não anterior ao início. */
    startedMonth: smallint('started_month'),
    startedYear: smallint('started_year'),
    endedMonth: smallint('ended_month'),
    endedYear: smallint('ended_year'),
    /** Tempo de jogo em minutos. Só se informa em Zerado, mas é mantido ao sair de Zerado. */
    playMinutes: integer('play_minutes'),
    /** Screenshot da entrada: uma por entrada, pública (referência da imagem no armazenamento). */
    screenshotRef: text('screenshot_ref'),
    screenshotSpoiler: boolean('screenshot_spoiler').notNull().default(false),
  },
  (table) => [
    uniqueIndex('shelf_entries_user_game_key').on(table.userId, table.gameId),
    index('shelf_entries_user_status_idx').on(table.userId, table.status, table.statusChangedAt),
  ],
);

/**
 * Tag do usuário na Game Shelf: nome e cor (neutral, wine, petrol, olive, rose, sky). São da pessoa e separadas das
 * categorias do IGDB. O nome é único por pessoa sem diferenciar maiúsculas de minúsculas.
 */
export const tags = pgTable(
  'tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull().default('neutral'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('tags_user_name_key').on(table.userId, sql`lower(${table.name})`)],
);

/** Tags de uma entrada. Excluir a tag (ou a entrada) remove só a associação; o jogo continua na Game Shelf. */
export const shelfEntryTags = pgTable(
  'shelf_entry_tags',
  {
    entryId: uuid('entry_id')
      .notNull()
      .references(() => shelfEntries.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.entryId, table.tagId] }), index('shelf_entry_tags_tag_idx').on(table.tagId)],
);

/**
 * Denúncia de screenshot. Só registra (decisão de 11/11/2026): quem denunciou, qual imagem e o motivo, para revisão
 * posterior. Não esconde a imagem nem tem painel de moderação. A referência da imagem é guardada junto, para a denúncia
 * continuar fazendo sentido se a entrada for trocada ou removida (o entry_id fica nulo se a entrada sair).
 */
export const screenshotReports = pgTable(
  'screenshot_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entryId: uuid('entry_id').references(() => shelfEntries.id, { onDelete: 'set null' }),
    screenshotRef: text('screenshot_ref').notNull(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** inappropriate, spam, spoiler ou other. */
    reason: text('reason').notNull(),
    details: text('details'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('screenshot_reports_reporter_image_key').on(table.reporterId, table.screenshotRef), index('screenshot_reports_entry_idx').on(table.entryId)],
);

/**
 * Quem segue quem (Feed). Seguir não exige aprovação (perfil sempre público). Uma linha por par; ninguém segue a si
 * mesmo. Sai junto com a conta de qualquer um dos dois (cascata).
 */
export const follows = pgTable(
  'follows',
  {
    followerId: uuid('follower_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    followeeId: uuid('followee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followeeId] }),
    index('follows_followee_idx').on(table.followeeId),
    check('follows_not_self', sql`${table.followerId} <> ${table.followeeId}`),
  ],
);

/**
 * Atividade do Game Shelf (entrega 3, parte 2; `01_produto/regras-de-negocio/atividade-compartilhada.md`). Cada mudança que
 * a regra lista (adicionou, começou, zerou, parou, nota, review, screenshot) vira uma linha, **com os valores daquele
 * momento** (o post de atividade conta o que aconteceu, não o estado de hoje). Nada vira post sem o clique em
 * Compartilhar. `kind`: `added`, `started`, `finished`, `stopped`, `rated`, `review` ou `screenshot` (ver
 * `src/lib/shelf/activity.ts`). Sai com a conta; se a entrada sai da Game Shelf, `entryId` fica nulo e a linha só
 * continua existindo se já virou post.
 */
export const shelfActivities = pgTable(
  'shelf_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entryId: uuid('entry_id').references(() => shelfEntries.id, { onDelete: 'set null' }),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    kind: text('kind').notNull(),
    /** Coluna do jogo no momento da atividade (o selo do card). */
    status: text('status').notNull(),
    platform: text('platform'),
    rating: smallint('rating'),
    playMinutes: integer('play_minutes'),
    /** Texto da review no momento (o post mostra um trecho). Só em `review`. */
    review: text('review'),
    /** Referência da screenshot. Só em `screenshot`. */
    screenshotRef: text('screenshot_ref'),
    /** Review ou screenshot com spoiler geram post com spoiler ativo. */
    spoiler: boolean('spoiler').notNull().default(false),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [index('shelf_activities_entry_idx').on(table.entryId, table.createdAt), index('shelf_activities_user_idx').on(table.userId, table.createdAt)],
);

/**
 * Post do Feed (`01_produto/regras-de-negocio/feed.md`): texto até 1.500 caracteres, 1 imagem e até 10 jogos marcados
 * (qualquer jogo do IGDB, não precisa estar no Game Shelf; ver `postGames`). Texto ou imagem é obrigatório (só marcar o
 * jogo não basta). `spoiler` vale para o post inteiro (texto e imagem). `editedAt` só é preenchido depois de uma edição.
 * Excluir o post apaga os comentários e curtidas dele (quando existirem) e a imagem fica a cargo de quem exclui (ver
 * `src/lib/feed/posts.ts`).
 */
export const posts = pgTable(
  'posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull().default(''),
    /** Referência da imagem no armazenamento (`posts/...`). Nulo: post sem imagem. */
    imageRef: text('image_ref'),
    spoiler: boolean('spoiler').notNull().default(false),
    createdAt: instant('created_at').notNull().defaultNow(),
    editedAt: instant('edited_at'),
    /**
     * Atividade que este post compartilha (`shelfActivities`). Nulo: post comum. No máximo um post por atividade
     * (índice único): apagar o post libera o botão de Compartilhar de novo.
     */
    activityId: uuid('activity_id').references(() => shelfActivities.id),
  },
  (table) => [
    index('posts_created_idx').on(table.createdAt, table.id),
    index('posts_user_created_idx').on(table.userId, table.createdAt),
    uniqueIndex('posts_activity_key').on(table.activityId),
  ],
);

/**
 * Jogos marcados em um post (até 10; entrega B do Feed, 16/11/2026). `position` guarda a ordem em que a pessoa os
 * escolheu (começa em 0). Um jogo aparece uma vez por post. Excluir o post apaga as marcas dele. Vem da migração
 * `0011`, que copiou o antigo `posts.game_id`.
 */
export const postGames = pgTable(
  'post_games',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    position: smallint('position').notNull(),
  },
  (table) => [primaryKey({ columns: [table.postId, table.gameId] }), index('post_games_game_idx').on(table.gameId), index('post_games_post_position_idx').on(table.postId, table.position)],
);

/**
 * Curtida de post (entrega 2 do Feed, 17/11/2026): uma por pessoa e post, sem lista pública de quem curtiu (só o
 * contador). Sai junto com o post ou com a conta.
 */
export const postLikes = pgTable(
  'post_likes',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.postId, table.userId] }), index('post_likes_user_idx').on(table.userId)],
);

/**
 * Comentário (entrega 2 do Feed): só texto, até 500 caracteres, com 1 nível de resposta (`parentId` aponta para um
 * comentário de 1º nível). `hiddenAt`: o dono do post ocultou (o texto só aparece para ele e para o autor do
 * comentário; as respostas saem junto). `deletedAt`: o autor excluiu um comentário que tem respostas, então fica o
 * registro sem texto ("Comentário excluído"); sem respostas, a linha é apagada de vez. Excluir o post apaga tudo.
 */
export const comments = pgTable(
  'comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => comments.id, { onDelete: 'cascade' }),
    body: text('body').notNull().default(''),
    createdAt: instant('created_at').notNull().defaultNow(),
    editedAt: instant('edited_at'),
    hiddenAt: instant('hidden_at'),
    deletedAt: instant('deleted_at'),
  },
  (table) => [index('comments_post_created_idx').on(table.postId, table.createdAt, table.id), index('comments_parent_idx').on(table.parentId), index('comments_user_idx').on(table.userId)],
);

/** Curtida de comentário (ou resposta): uma por pessoa, só o contador é público. Sai junto com o comentário ou a conta. */
export const commentLikes = pgTable(
  'comment_likes',
  {
    commentId: uuid('comment_id')
      .notNull()
      .references(() => comments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.commentId, table.userId] }), index('comment_likes_user_idx').on(table.userId)],
);

/**
 * Denúncia de post, comentário ou usuário (entrega 3 do Feed, 17/11/2026). Só registra para revisão futura: não
 * esconde nada nem tem painel (mesma regra da denúncia de screenshot). Exatamente um dos três alvos é preenchido.
 * `reason`: inappropriate, spam, spoiler ou other; `details`: texto opcional de até 500 caracteres. Uma denúncia por
 * pessoa e alvo. Se o alvo for excluído (ou a conta, no caso do usuário), as denúncias dele saem junto.
 */
export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    postId: uuid('post_id').references(() => posts.id, { onDelete: 'cascade' }),
    commentId: uuid('comment_id').references(() => comments.id, { onDelete: 'cascade' }),
    reportedUserId: uuid('reported_user_id').references(() => users.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    details: text('details'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    check('reports_one_target', sql`num_nonnulls(${table.postId}, ${table.commentId}, ${table.reportedUserId}) = 1`),
    uniqueIndex('reports_reporter_post_key').on(table.reporterId, table.postId),
    uniqueIndex('reports_reporter_comment_key').on(table.reporterId, table.commentId),
    uniqueIndex('reports_reporter_user_key').on(table.reporterId, table.reportedUserId),
    index('reports_post_idx').on(table.postId),
    index('reports_comment_idx').on(table.commentId),
    index('reports_user_idx').on(table.reportedUserId),
  ],
);

export type User = typeof users.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Game = typeof games.$inferSelect;
export type ShelfEntry = typeof shelfEntries.$inferSelect;

/**
 * Retrospectiva anual de uma pessoa (`01_produto/regras-de-negocio/retrospectiva.md`): a ordem que ela escolheu e os
 * jogos que ela deixou de fora. Os dados de cada jogo continuam na entrada da Game Shelf.
 */
export const retrospectives = pgTable(
  'retrospectives',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    year: smallint('year').notNull(),
    /** Ids das entradas, na ordem do top. Vazio: a ordem ainda não foi confirmada. */
    rankedEntryIds: jsonb('ranked_entry_ids').$type<string[]>().notNull().default([]),
    /** Entradas que a pessoa tirou da retrospectiva ("Não foi em 2026" ou "Remover"). */
    excludedEntryIds: jsonb('excluded_entry_ids').$type<string[]>().notNull().default([]),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.year] })],
);
