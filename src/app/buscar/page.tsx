import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppFooter } from '@/app/_components/AppFooter';
import { AppTopBars } from '@/app/_components/AppTopBars';
import { PageSkeleton } from '@/app/_components/PageSkeleton';
import { requireViewer } from '@/lib/auth/current-user';
import { cleanQuery } from '@/lib/search/limits';
import { searchMessages as t } from '@/lib/search/messages';
import feed from '../feed/feed.module.css';
import { SearchView } from './_components/SearchView';

export const metadata: Metadata = { title: t.title };

/** Busca de pessoas e jogos (`01_produto/regras-de-negocio/feed.md`, "Busca na barra"). */
async function Search({ searchParams }: Pick<PageProps<'/buscar'>, 'searchParams'>) {
  const viewer = await requireViewer();
  const { q } = await searchParams;
  const query = typeof q === 'string' ? cleanQuery(q) : '';
  return (
    <div className={feed.page}>
      <AppTopBars viewer={viewer} current="buscar" query={query} />
      <main className={feed.postLayout}>
        <SearchView query={query} />
      </main>
      <AppFooter />
    </div>
  );
}

export default function SearchPage({ searchParams }: PageProps<'/buscar'>) {
  return (
    <Suspense fallback={<PageSkeleton layout="list" />}>
      <Search searchParams={searchParams} />
    </Suspense>
  );
}
