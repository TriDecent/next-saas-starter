'use server';

import { getAuthService } from '@/infrastructure/composition/factory';
import { SANDBOX_CREDENTIALS } from './sandbox-credentials';

export async function signInAsSandboxAdmin() {
  const service = await getAuthService();

  return service.signIn({ ...SANDBOX_CREDENTIALS.admin, rememberMe: true });
}

export async function signInAsSandboxModerator() {
  const service = await getAuthService();

  return service.signIn({ ...SANDBOX_CREDENTIALS.moderator, rememberMe: true });
}
