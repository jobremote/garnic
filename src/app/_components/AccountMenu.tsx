'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { Avatar, Menu, MenuOption } from 'nogasds';
import { logoutAction } from '@/app/(auth)/actions';
import { navMessages as t } from '@/lib/notifications/messages';

/** Avatar da barra superior: abre o menu com "Meu perfil" e "Sair" (decisão de 30/11/2026). */
export function AccountMenu({ name, username, avatarUrl }: { name: string; username: string; avatarUrl?: string }) {
  const router = useRouter();
  return (
    <Menu label={t.accountMenu} trigger={<Avatar name={name} src={avatarUrl} size="md" />}>
      <MenuOption icon="person" onClick={() => router.push(`/perfil/${username}`)}>
        {t.myProfile}
      </MenuOption>
      <MenuOption icon="arrow-back" onClick={() => startTransition(() => logoutAction())}>
        {t.logout}
      </MenuOption>
    </Menu>
  );
}
