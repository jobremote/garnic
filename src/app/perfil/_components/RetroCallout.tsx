'use client';

import { ButtonLink, Callout } from 'nogasds';
import { retroMessages as t } from '@/lib/retro/messages';
import { TOP_SIZE, type RetroBanner } from '@/lib/retro/rules';

/** O convite no perfil. Só quem é dono do perfil vê, até o prazo do banner. */
export function RetroCallout({ retro }: { retro: RetroBanner }) {
  const ready = retro.kind === 'ready';
  return (
    <Callout
      overline={t.title}
      title={ready ? t.bannerReadyTitle : t.bannerInviteTitle}
      action={<ButtonLink href="/retrospectiva">{ready ? t.bannerSee : t.bannerUpdate}</ButtonLink>}
    >
      {retro.kind === 'ready' ? t.bannerReady(retro.count, Math.min(TOP_SIZE, retro.count)) : retro.kind === 'empty' ? t.bannerEmpty : t.bannerInvite(retro.complete, retro.missing)}
    </Callout>
  );
}
