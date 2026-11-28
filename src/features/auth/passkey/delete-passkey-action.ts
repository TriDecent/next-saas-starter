'use server';

import type { AccountSecurityMutationResult } from '@/features/auth/server';
import { getAccountSecurityService } from '@/infrastructure/composition/factory';
import {
  ajRestrictiveAuthenticated,
  handleDeniedInServerAction,
} from '@/lib/arcjet';
import { COOKIES, ROUTES } from '@/shared/constants';
import { request } from '@arcjet/next';
import { refresh } from 'next/cache';
import { cookies } from 'next/headers';

export async function deletePasskeyAction(
  passkeyId: string
): Promise<AccountSecurityMutationResult> {
  const [req, cookiesList] = await Promise.all([request(), cookies()]);

  const sudoToken = cookiesList.get(COOKIES['sudo-token'].name);
  const service = await getAccountSecurityService(
    ROUTES.settings.nested.security.href
  );

  const decision = await ajRestrictiveAuthenticated.protect(req, {
    action: 'disable-2fa',
    userId: service.actor.id,
  });
  if (decision.isDenied()) handleDeniedInServerAction(decision);

  const response = await service.deletePasskey(passkeyId, sudoToken?.value);

  refresh();

  return response;
}
