/**
 * Arrastar uma linha da lista de ordem, com o dedo ou com o mouse, por um mecanismo só (eventos de ponteiro). Não usa o
 * arrastar nativo do navegador, que no Android briga com o de toque.
 *
 * Com o dedo, o arrastar começa **pela alça** (no resto da linha o toque rola a página); com o mouse, por qualquer ponto
 * da linha. A lista se reorganiza enquanto a pessoa arrasta.
 */
import { autoScrollStep, dropIndexAt } from '@/app/perfil/_components/touch-drag';

export interface RankDragOptions {
  onStart: (entryId: string) => void;
  onMove: (entryId: string, index: number) => void;
  onEnd: () => void;
}

/** Liga o arrastar à lista. Devolve a função que desliga. */
export function attachRankDrag(list: HTMLElement, { onStart, onMove, onEnd }: RankDragOptions): () => void {
  let active: { entryId: string; pointerId: number; y: number } | null = null;
  let frame = 0;

  const place = () => {
    if (active) onMove(active.entryId, dropIndexAt(list, active.y, active.entryId));
  };

  // Perto do topo ou do fim da tela, a página rola sozinha (a margem de baixo desconta a barra de navegação).
  const tick = () => {
    if (!active) return;
    const step = autoScrollStep(active.y, 0, window.innerHeight, 110, 12);
    if (step !== 0) {
      window.scrollBy(0, step);
      place();
    }
    frame = requestAnimationFrame(tick);
  };

  const move = (event: PointerEvent) => {
    if (!active || event.pointerId !== active.pointerId) return;
    active.y = event.clientY;
    place();
  };

  const end = (event?: PointerEvent) => {
    if (!active || (event && event.pointerId !== active.pointerId)) return;
    active = null;
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    onEnd();
  };

  const start = (event: PointerEvent) => {
    if (active || event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest('button')) return; // as setas
    if (event.pointerType !== 'mouse' && !target.closest('.nds-ranking-item__handle')) return;
    const entryId = target.closest<HTMLElement>('[data-entry-id]')?.dataset.entryId;
    if (!entryId) return;
    event.preventDefault(); // não seleciona texto nem arrasta a capa
    active = { entryId, pointerId: event.pointerId, y: event.clientY };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    onStart(entryId);
    frame = requestAnimationFrame(tick);
  };

  list.addEventListener('pointerdown', start);
  return () => {
    end();
    list.removeEventListener('pointerdown', start);
  };
}
