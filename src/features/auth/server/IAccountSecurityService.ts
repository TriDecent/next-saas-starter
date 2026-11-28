import type { Session, User } from '@/generated/prisma/client';
import type { auth } from '@/lib/auth';
import type {
  AccountSecurityMutationResult,
  AuthenticatePriorResult,
  ChangeEmailInput,
  ChangePasswordInput,
  Enable2FAResult,
  GenerateBackUpCodesInput,
  GenerateBackUpCodesResult,
} from './account-security-dtos';

export interface IAccountSecurityService {
  readonly actor: User;
  readonly currentSession: Session;

  listMyAccounts(): ReturnType<typeof auth.api.listUserAccounts>;
  listMyPasskey(): ReturnType<typeof auth.api.listPasskeys>;
  listMySessions(): ReturnType<typeof auth.api.listSessions>;
  deleteAccount(token?: string): Promise<void>;
  revokeSessionWithToken(token: string): Promise<void>;
  authenticatePrior(
    password: string,
    totp?: string
  ): Promise<AuthenticatePriorResult>;
  changeEmail(
    params: ChangeEmailInput,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult>;
  deletePasskey(
    passkeyId: string,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult>;
  changePassword(
    params: ChangePasswordInput,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult>;
  disable2FA(
    password: string,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult>;
  enable2FA(password: string, sudoToken?: string): Promise<Enable2FAResult>;
  generateBackUpCodes(
    input: GenerateBackUpCodesInput
  ): Promise<GenerateBackUpCodesResult>;
}
