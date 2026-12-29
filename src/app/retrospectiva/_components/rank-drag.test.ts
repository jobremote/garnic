// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { attachRankDrag } from './rank-drag';

// jsdom não tem PointerEvent: o mínimo que o arrastar lê.
const pointer = (target: EventTarget, type: string, clientY: number, pointerType = 'touch') => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
  Object.assign(event, { pointerId: 1, pointerType });
  target.dispatchEvent(event);
};

function setup() {
  const list = document.createElement('ol');
  list.innerHTML = ['a', 'b', 'c']
    .map((id) => `<li data-entry-id="${id}"><span class="nds-ranking-item__handle"></span><span class="text">${id}</span><button></button></li>`)
    .join('');
  document.body.appendChild(list);
  list.querySelectorAll('li').forEach((row, index) => {
    row.getBoundingClientRect = () => ({ top: 200 + index * 100, height: 100 }) as DOMRect;
  });
  const calls = { onStart: vi.fn(), onMove: vi.fn(), onEnd: vi.fn() };
  const detach = attachRankDrag(list, calls);
  const part = (id: string, selector: string) => list.querySelector(`[data-entry-id="${id}"] ${selector}`) as Element;
  return { list, calls, detach, part };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('arrastar na ordem', () => {
  it('com o dedo, começa pela alça, move enquanto arrasta e termina ao soltar', () => {
    const { calls, part, detach } = setup();
    pointer(part('c', '.nds-ranking-item__handle'), 'pointerdown', 450);
    expect(calls.onStart).toHaveBeenCalledWith('c');
    pointer(window, 'pointermove', 210);
    expect(calls.onMove).toHaveBeenLastCalledWith('c', 0);
    pointer(window, 'pointerup', 210);
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
    calls.onMove.mockClear();
    pointer(window, 'pointermove', 450);
    expect(calls.onMove).not.toHaveBeenCalled();
    detach();
  });

  it('com o dedo fora da alça ou nas setas, não arrasta', () => {
    const { calls, part, detach } = setup();
    pointer(part('a', '.text'), 'pointerdown', 210);
    pointer(part('a', 'button'), 'pointerdown', 210, 'mouse');
    expect(calls.onStart).not.toHaveBeenCalled();
    detach();
  });

  it('com o mouse, qualquer ponto da linha arrasta', () => {
    const { calls, part, detach } = setup();
    pointer(part('a', '.text'), 'pointerdown', 210, 'mouse');
    expect(calls.onStart).toHaveBeenCalledWith('a');
    detach();
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
  });
});
