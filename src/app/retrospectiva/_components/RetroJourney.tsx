'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { retroMessages as t } from '@/lib/retro/messages';
import { isComplete, suggestOrder, type RetroGame } from '@/lib/retro/rules';
import { ChooseStep } from './ChooseStep';
import { DetailStep } from './DetailStep';
import { OrderStep } from './OrderStep';
import { ResultStep } from './ResultStep';

type Step = { kind: 'choose' } | { kind: 'detail'; index: number } | { kind: 'order' } | { kind: 'result' };

/** A jornada: escolher os jogos, completar um por um, ordenar e baixar a imagem. */
export function RetroJourney({ initialGames, initialRanked, lastMonth, username }: { initialGames: RetroGame[]; initialRanked: string[]; lastMonth: number; username: string }) {
  const router = useRouter();
  const [games, setGames] = useState(initialGames);
  const [ranked, setRanked] = useState(initialRanked);
  const [step, setStep] = useState<Step>(() =>
    initialGames.some((game) => isComplete(game) && initialRanked.includes(game.entryId)) ? { kind: 'result' } : { kind: 'choose' },
  );
  const complete = games.filter(isComplete);
  const order = suggestOrder(complete, ranked);

  // Cada etapa começa do topo.
  const position = step.kind === 'detail' ? `detail-${games[step.index]?.entryId}` : step.kind;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [position]);

  const later = () => router.push('/perfil');

  if (step.kind === 'detail' && games[step.index]) {
    const game = games[step.index];
    const next = (list: RetroGame[], index: number) => {
      if (index < list.length) setStep({ kind: 'detail', index });
      else setStep(list.some(isComplete) ? { kind: 'order' } : { kind: 'choose' });
    };
    return (
      <DetailStep
        key={game.entryId}
        game={game}
        current={step.index + 1}
        total={games.length}
        lastMonth={lastMonth}
        onSaved={(saved) => {
          const list = games.map((item) => (item.entryId === saved.entryId ? saved : item));
          setGames(list);
          next(list, step.index + 1);
        }}
        onExcluded={() => {
          const list = games.filter((item) => item.entryId !== game.entryId);
          setGames(list);
          next(list, step.index);
        }}
        onLater={later}
      />
    );
  }

  if (step.kind === 'order' && complete.length > 0) {
    return (
      <OrderStep
        games={complete}
        initialOrder={order}
        onConfirm={(ids) => {
          setRanked(ids);
          setStep({ kind: 'result' });
        }}
      />
    );
  }

  if (step.kind === 'result' && complete.length > 0) {
    return (
      <ResultStep
        games={order.map((id) => complete.find((game) => game.entryId === id) as RetroGame)}
        username={username}
        onAdjust={() => setStep({ kind: 'order' })}
        onEditGames={() => setStep({ kind: 'choose' })}
      />
    );
  }

  return (
    <ChooseStep
      title={t.chooseTitle}
      games={games}
      onAdd={(game) => setGames((list) => (list.some((item) => item.entryId === game.entryId) ? list : [...list, game]))}
      onRemove={(entryId) => setGames((list) => list.filter((item) => item.entryId !== entryId))}
      onContinue={() => setStep({ kind: 'detail', index: 0 })}
      onLater={later}
    />
  );
}
