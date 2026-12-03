'use client';

import Link from 'next/link';
import { ResultItem, SuggestedAccount } from 'nogasds';
import { FollowButton } from '@/app/feed/_components/FollowButton';
import { feedMessages } from '@/lib/feed/messages';
import type { GameMatch } from '@/lib/search/games';
import { searchMessages as t } from '@/lib/search/messages';
import type { PersonResult } from '../actions';

/** Linha de pessoa: leva ao perfil e tem Seguir direto no resultado (a própria conta não tem botão). */
export function PersonRow({ person }: { person: PersonResult }) {
  return (
    <SuggestedAccount
      name={person.name}
      handle={`@${person.username}`}
      avatar={{ src: person.avatarUrl }}
      href={`/perfil/${person.username}`}
      linkComponent={Link}
      linkLabel={feedMessages.viewProfileOf(person.name)}
      action={person.self ? undefined : <FollowButton userId={person.id} name={person.name} initialFollowing={person.following} />}
    />
  );
}

export function GameList({ games, opening, onOpen }: { games: GameMatch[]; opening: number | null; onOpen: (igdbId: number) => void }) {
  return (
    <ul>
      {games.map((game) => (
        <ResultItem
          key={game.igdbId}
          title={game.name}
          detail={opening === game.igdbId ? t.opening : game.detail}
          thumbnail={game.coverUrl}
          href={game.href}
          linkComponent={Link}
          onSelect={game.href ? undefined : () => onOpen(game.igdbId)}
          aria-busy={opening === game.igdbId || undefined}
        />
      ))}
    </ul>
  );
}
