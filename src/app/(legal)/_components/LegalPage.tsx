import type { ReactNode } from 'react';
import { LegalBackLink } from './LegalBackLink';
import styles from './legal.module.css';

/** Moldura dos Termos e da Privacidade: coluna de leitura única, com "Voltar" no começo e no fim. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>Garnic</p>
        <h1 className={styles.title}>{title}</h1>
        <LegalBackLink />
      </header>
      {children}
      <LegalBackLink />
    </main>
  );
}
