// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RetroGame } from '@/lib/retro/rules';
import { OrderStep } from './OrderStep';

vi.mock('../actions', () => ({ saveRankingAction: vi.fn(async () => true) }));

const game = (entryId: string, name: string, rating: number): RetroGame => ({ entryId, igdbId: 1, name, rating, month: 6, hours: null });
const names = () => screen.getAllByRole('listitem').map((row) => row.querySelector('.nds-ranking-item__title')?.textContent);

afterEach(cleanup);

describe('ordem da retrospectiva', () => {
  it('as setas movem o jogo; só a primeira e a última ficam desligadas', () => {
    render(<OrderStep games={[game('a', 'Alfa', 5), game('b', 'Beta', 4)]} initialOrder={['a', 'b']} onConfirm={() => {}} />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Subir Alfa' }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Descer Beta' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Subir Beta' }));
    expect(names()).toEqual(['Beta', 'Alfa']);
    fireEvent.click(screen.getByRole('button', { name: 'Descer Beta' }));
    expect(names()).toEqual(['Alfa', 'Beta']);
  });
});
