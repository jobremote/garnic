# Garnic

Rede social de gamers: catálogo pessoal de jogos (IGDB) e feed no mesmo lugar. MVP web responsivo, em português.

As regras de produto, o PRD e as decisões ficam na pasta de gestão do projeto (`01_produto`, `00_gestao`), fora deste repositório.

## Estado atual

Entregas feitas: **cadastro por e-mail, validação por código de 6 dígitos, login, recuperar senha, login e cadastro com Google e o Perfil** (ver, editar nome, @usuário e bio, trocar e remover avatar e capa; nome troca a cada 60 dias, @usuário a cada 30, com histórico interno). O **Game Shelf** (kanban, entradas, tags, screenshots) e a **primeira entrega do Feed** (posts com texto, imagem, jogo marcado e spoiler; editar e excluir; seguir; abas Seguindo e Meus jogos; "Quem seguir") estão prontos. Denunciar, curtir, comentar e compartilhar atividade do Game Shelf entram nas próximas entregas do Feed. As imagens ficam no **Vercel Blob** (homologação e produção; o navegador envia direto ao Blob, por causa do limite de 4,5 MB das funções da Vercel) ou, em desenvolvimento sem token, em disco local (`.data/uploads`). Sem o Blob configurado num ambiente publicado, o envio de imagem fica desabilitado, com aviso na tela. Entra nas próximas o resto do MVP (Game Shelf, feed).

| Rota | O que é |
| --- | --- |
| `/entrar` | Login com e-mail e senha |
| `/cadastrar` | Cadastro por e-mail |
| `/cadastrar/validar` | Código de 6 dígitos enviado por e-mail |
| `/cadastrar/validado` | E-mail validado |
| `/cadastro-expirado` | Conta não validada em 24 h foi excluída |
| `/cadastrar/google` | Quem entrou com o Google (e-mail novo) escolhe o @usuário |
| `/entrar/vincular-google` | E-mail do Google já tem conta: confirma a senha para vincular |
| `/entrar/erro-google` | Não foi possível entrar com o Google |
| `/api/auth/google` e `/api/auth/google/callback` | Início e volta do OAuth do Google |
| `/dev/google` | Google simulado (só em desenvolvimento, sem credenciais) |
| `/recuperar-senha` | Esqueci a senha: pede o e-mail e envia o link |
| `/redefinir-senha?token=…` | Criar nova senha (link de 30 minutos, uso único) |
| `/redefinir-senha/concluida` | Senha atualizada |
| `/termos`, `/privacidade` | Páginas provisórias (os textos ainda serão redigidos) |
| `/perfil` | Leva ao perfil de quem está logado |
| `/perfil/[username]` | Perfil de qualquer usuário (só para quem está logado): capa, avatar, nome, bio, contadores (Seguidores e Seguindo reais), Game Shelf e posts. No perfil próprio, "Editar perfil"; no de outra pessoa, Seguir |
| `/media/...` | Imagens de avatar, capa, screenshot e post guardadas em disco (só desenvolvimento; na nuvem vêm direto do Blob) |
| `/api/profile-images` | Envio de avatar, capa, screenshot e imagem de post: entrega ao navegador o token do Blob (só para a pasta do próprio usuário) ou, em desenvolvimento, grava em disco |
| `/` | **Feed** (só para quem está logado): criar post, abas Seguindo e Meus jogos (`/?aba=meus-jogos`), cold start e "Quem seguir" |
| `/dev/emails` | Caixa de saída de desenvolvimento (só fora de produção) |

## Stack

Next.js (App Router, Cache Components) + TypeScript, Postgres com Drizzle (Neon na nuvem, Postgres embutido no computador), design system **NogasDS**. Detalhes em `05_tecnico/arquitetura/stack-e-esteira.md`.

## Rodar no computador

Precisa de Node 20 ou superior (testado com Node 24). Não precisa de conta externa nem de Docker.

```bash
npm install
npm run dev        # http://localhost:3000
```

- **Banco:** sem `DATABASE_URL`, o Garnic usa um Postgres embutido (PGlite) em `.data/pglite`, criado e migrado sozinho. Para começar do zero, apague a pasta `.data`.
- **E-mail:** o código de 6 dígitos e o link de recuperar senha não são enviados de verdade. Eles aparecem no terminal e em `http://localhost:3000/dev/emails`.
- **Variáveis:** copie `.env.example` para `.env.local` só se precisar mudar algo (por exemplo, `APP_URL`, se rodar em outra porta, para o link do e-mail apontar certo). Nenhuma senha, chave ou token entra no repositório (ele é público).

## Login com Google

Sem credenciais, em desenvolvimento, o botão do Google leva a uma tela local (`/dev/google`) que simula o Google: dá para testar cadastro, login e vínculo sem conta no Google Cloud. Para usar o Google de verdade:

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto (ou use um existente).
2. Em **APIs e serviços > Tela de permissão OAuth**, configure o app (tipo **Externo**, nome, e-mail de suporte; em teste, adicione seu e-mail como usuário de teste). Os escopos são só `openid`, `email` e `profile`.
3. Em **APIs e serviços > Credenciais > Criar credenciais > ID do cliente OAuth**, escolha **Aplicativo da Web** e cadastre o **URI de redirecionamento autorizado**: `http://localhost:3000/api/auth/google/callback` (e, quando houver, o de homologação e o de produção, no mesmo formato, com o endereço de cada ambiente).
4. Copie o ID do cliente e a chave secreta para o `.env.local` (`GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`) e defina `APP_URL` com o mesmo endereço usado no passo 3. Reinicie o servidor.

A chave secreta nunca vai para o repositório (ele é público); nos ambientes publicados ela fica só nas configurações do ambiente.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run check` | Lint, tipos, testes e build (o mesmo que o CI roda) |
| `npm test` | Testes (Vitest): regras de cadastro, código, sessão e telas |
| `npm run db:generate` | Gera uma migração a partir de `src/lib/db/schema.ts` |
| `npm run db:migrate` | Aplica as migrações no banco de `DATABASE_URL` (Neon) |
| `npm run db:purge` | Exclui contas não validadas há mais de 24 h |

## Como o código está organizado

```
src/
  app/
    (auth)/            telas de login e cadastro (layout de tela dividida do Figma)
      _components/     formulários e partes das telas
      actions.ts       ações de servidor: cadastro, login, validação e sair
    dev/emails/        caixa de saída de desenvolvimento
  lib/
    auth/              regras de cadastro, código, sessão e senha (sem dependência do Next)
    db/                esquema, conexão (Neon ou PGlite) e migrações
    email/             envio de e-mail (caixa de desenvolvimento e Resend em produção)
drizzle/               migrações SQL
```

A lógica de cadastro, código e sessão fica em `src/lib/auth` e recebe o banco e a hora como parâmetro: por isso os testes rodam contra um Postgres em memória, sem mocks de banco.

## Design system (NogasDS)

O Garnic só **consome** o NogasDS (`jobremote/nogasds`), instalado por tag do GitHub. Regras:

- Componente que faltar nasce primeiro no Figma e no NogasDS, nunca improvisado numa tela do Garnic.
- Estilos usam só tokens **semânticos** (`--nds-surface-*`, `--nds-text-*`, `--nds-space-gap-*`, `--nds-space-inset-*`, `--nds-stroke-*`, `--nds-radius-*`). Nunca os primitivos (`--nds-space-2`, `--nds-stroke-hairline` etc.).
- Para atualizar: troque a tag em `package.json` (`#vX.Y.Z`) e rode `npm install`.

## Esteira

Branch própria, pull request para `develop` (homologação), pull request para `main` (produção, com aprovação). O CI roda em todo pull request. Segredos ficam só nas configurações de cada ambiente.

## Publicação (Vercel e Neon)

- `develop` é a homologação e `main` é a produção; as duas rodam as migrações do Neon no build (`npm run build:deploy`). Pull requests só geram o build.
- Variáveis de cada ambiente (veja `.env.example`): `AUTH_SECRET`, `DATABASE_URL`, `EMAIL_PROVIDER` (só na homologação), `RESEND_API_KEY` e `EMAIL_FROM` (só na produção), `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `BLOB_STORE_ID` (criada pela Vercel ao ligar o Blob store público ao projeto, nos ambientes escolhidos; a autenticação é por OIDC, sem token fixo; sem o Blob não há envio de imagem).
- Na Vercel o app roda como produção: o Google simulado (`/dev/google`) não existe e as variáveis acima são obrigatórias. Na homologação, `EMAIL_PROVIDER=dev` mostra os e-mails em `/dev/emails`.
