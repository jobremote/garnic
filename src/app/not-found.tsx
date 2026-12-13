import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from 'nogasds';
import { AppFooter } from './_components/AppFooter';
import styles from './not-found.module.css';

export const metadata: Metadata = { title: 'Página não encontrada' };

/**
 * Página "não encontrado" do Garnic (C7, 30/11/2026): vale para endereços que não existem e para perfil, jogo, post ou
 * galeria que não existem (`notFound()`). Fica no tema do Garnic, em português, com volta ao início.
 */
export default function NotFound() {
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href="/" className={styles.brand} aria-label="Garnic, ir para o início">
          Garnic
        </Link>
      </header>
      <main className={styles.main}>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>Não encontramos esta página</h1>
        <p className={styles.text}>O endereço pode estar errado, ou o conteúdo foi apagado.</p>
        <ButtonLink href="/">Voltar ao início</ButtonLink>
      </main>
      <AppFooter />
    </div>
  );
}
