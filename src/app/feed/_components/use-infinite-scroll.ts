'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

/**
 * Rolagem infinita (decisão de 03/12/2026): chama `onLoadMore` quando o marcador perto do fim da lista entra na tela
 * (com 400 px de folga). `enabled` desliga enquanto carrega ou depois de uma falha; `watch` (ex.: o cursor) refaz a
 * observação, para continuar carregando se o marcador ainda estiver à vista. Sem `IntersectionObserver`, `supported` é
 * falso e a tela mantém o botão "Ver mais".
 */
export function useInfiniteScroll({ enabled, watch, onLoadMore }: { enabled: boolean; watch: unknown; onLoadMore: () => void }) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const latest = useRef(onLoadMore);
  useEffect(() => {
    latest.current = onLoadMore;
  });
  // No servidor presume que existe (todo navegador atual tem), para a primeira pintura não trazer o botão à toa.
  const supported = useSyncExternalStore(
    () => () => {},
    () => typeof IntersectionObserver !== 'undefined',
    () => true,
  );
  useEffect(() => {
    if (!enabled || !node || !supported) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current();
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, node, supported, watch]);
  return { sentinel: setNode, supported };
}
