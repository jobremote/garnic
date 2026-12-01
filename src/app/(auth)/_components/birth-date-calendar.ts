import type { DatePickerProps } from 'nogasds';
import { MIN_AGE } from '@/lib/auth/birth-date';

/**
 * Calendário da data de nascimento (C2, 30/11/2026): abre na vista de anos, perto da idade mínima, para ninguém
 * precisar voltar mês a mês. "Hoje" só é lido quando o calendário abre (nada de data no pré-render).
 */
export const birthDateCalendar: Pick<DatePickerProps, 'initialView' | 'initialFocus'> = {
  initialView: 'years',
  initialFocus: (today) => new Date(today.getFullYear() - MIN_AGE, today.getMonth(), 1),
};

/** DD/MM/AAAA, como a pessoa digitaria. */
export const formatBirthDate = (date: Date) =>
  `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
