import { Skeleton } from 'nogasds';
import styles from './page-skeleton.module.css';

export type SkeletonLayout = 'feed' | 'profile' | 'game' | 'list';

/**
 * O que aparece enquanto a página carrega (C6, 30/11/2026), em vez da tela em branco: a barra de cima e blocos cinza
 * no formato da página. Anuncia "Carregando" para leitores de tela.
 */
export function PageSkeleton({ layout }: { layout: SkeletonLayout }) {
  return (
    <div className={styles.page} aria-busy="true">
      <p className={styles.srOnly} role="status">
        Carregando
      </p>
      <div className={styles.top}>
        <Skeleton width={88} height={20} />
        <Skeleton shape="circle" height={36} />
      </div>
      <div className={styles.content}>
        {layout === 'profile' ? (
          <>
            <Skeleton shape="block" height={160} />
            <div className={styles.row}>
              <Skeleton shape="circle" height={72} />
              <div className={styles.stack}>
                <Skeleton width="40%" height={20} />
                <Skeleton width="25%" />
              </div>
            </div>
            <div className={styles.columns}>
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} shape="block" height={260} />
              ))}
            </div>
          </>
        ) : layout === 'game' ? (
          <>
            <div className={styles.row}>
              <Skeleton shape="block" width={120} height={160} />
              <div className={styles.stack}>
                <Skeleton width="50%" height={28} />
                <Skeleton width="70%" />
                <Skeleton width="30%" />
              </div>
            </div>
            <Skeleton shape="block" height={140} />
            <Skeleton shape="block" height={140} />
          </>
        ) : (
          <div className={styles.narrow}>
            {layout === 'feed' ? <Skeleton shape="block" height={110} /> : <Skeleton width="35%" height={24} />}
            {[0, 1, 2].map((key) => (
              <div key={key} className={styles.card}>
                <div className={styles.row}>
                  <Skeleton shape="circle" height={40} />
                  <div className={styles.stack}>
                    <Skeleton width="45%" />
                    <Skeleton width="30%" />
                  </div>
                </div>
                <Skeleton width="90%" />
                <Skeleton width="70%" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
