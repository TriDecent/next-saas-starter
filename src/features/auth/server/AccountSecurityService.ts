import { createSudoToken } from '@/features/auth';
import { AppPolicy } from '@/features/authorization/global';
import type { Session, User } from '@/generated/prisma/client';
import type { IAuthenticatedExecutor } from '@/infrastructure/executors';
import { auth } from '@/lib/auth';
import { ROUTES } from '@/shared/constants';
import { getErrorMessage } from '@/shared/utils';
import type {
  AccountSecurityMutationResult,
  AuthenticatePriorResult,
  ChangeEmailInput,
  ChangePasswordInput,
  Enable2FAResult,
  GenerateBackUpCodesInput,
  GenerateBackUpCodesResult,
} from './account-security-dtos';
import type { IAccountSecurityService } from './IAccountSecurityService';

type AccountSecurityServiceDependencies = {
  executor: IAuthenticatedExecutor;
  actor: User;
  currentSession: Session;
  headers: Headers;
};

export class AccountSecurityService implements IAccountSecurityService {
  private readonly _executor: IAuthenticatedExecutor;
  private readonly _actor: User;
  private readonly _currentSession: Session;
  private readonly _headers: Headers;
  private readonly _userPolicy: ReturnType<typeof AppPolicy.getUserPolicyFor>;

  constructor({
    executor,
    actor,
    currentSession,
    headers,
  }: AccountSecurityServiceDependencies) {
    this._executor = executor;
    this._actor = actor;
    this._currentSession = currentSession;
    this._headers = headers;
    this._userPolicy = AppPolicy.getUserPolicyFor(actor);
  }

  get actor() {
    return this._actor;
  }

  get currentSession() {
    return this._currentSession;
  }

  listMyAccounts() {
    return auth.api.listUserAccounts({ headers: this._headers });
  }

  listMyPasskey() {
    return auth.api.listPasskeys({ headers: this._headers });
  }

  listMySessions() {
    return auth.api.listSessions({ headers: this._headers });
  }

  // deleteAccount handles sending a confirmation email and confirming deletion.
  async deleteAccount(token?: string): Promise<void> {
    try {
      await auth.api.deleteUser({
        headers: this._headers,
        body: { token, callbackURL: ROUTES.auth.href },
      });

      if (token) await auth.api.signOut({ headers: this._headers });
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  async revokeSessionWithToken(token: string): Promise<void> {
    try {
      await auth.api.revokeSession({ body: { token }, headers: this._headers });
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  authenticatePrior(
    password: string,
    totp?: string
  ): Promise<AuthenticatePriorResult> {
    return this._executor.runSafely(async () => {
      await auth.api.verifyPassword({
        body: { password },
        headers: this._headers,
      });

      if (this._actor.twoFactorEnabled && totp) {
        await auth.api.verifyTOTP({
          body: { code: totp },
          headers: this._headers,
        });
      }

      const sudoToken = await createSudoToken(this._actor.id);
      return { sudoToken };
    }, this.handleError);
  }

  changeEmail(
    { newEmail, callbackURL }: ChangeEmailInput,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult> {
    return this._executor.runWithSudo({
      actorId: this._actor.id,
      token: sudoToken,
      invalidTokenMessage:
        'You must re-authenticate to change your email address.',
      operation: async () => {
        this._userPolicy.assertCanChangeEmail();

        await auth.api.changeEmail({
          body: { newEmail, callbackURL },
          headers: this._headers,
        });
      },
      toErrorPayload: this.handleError,
    });
  }

  deletePasskey(
    passkeyId: string,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult> {
    return this._executor.runWithSudo({
      actorId: this._actor.id,
      token: sudoToken,
      invalidTokenMessage: 'You must re-authenticate to perform this action',
      operation: async () => {
        await auth.api.deletePasskey({
          body: { id: passkeyId },
          headers: this._headers,
        });
      },
      toErrorPayload: this.handleError,
    });
  }

  changePassword(
    params: ChangePasswordInput,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult> {
    return this._executor.runWithSudo({
      actorId: this._actor.id,
      token: sudoToken,
      invalidTokenMessage: 'Please re-authenticate to change your password.',
      operation: async () => {
        this._userPolicy.assertCanChangePassword();

        await auth.api.changePassword({
          body: params,
          headers: this._headers,
        });
      },
      toErrorPayload: this.handleError,
    });
  }

  disable2FA(
    password: string,
    sudoToken?: string
  ): Promise<AccountSecurityMutationResult> {
    return this._executor.runWithSudo({
      actorId: this._actor.id,
      token: sudoToken,
      invalidTokenMessage:
        'You must re-authenticate to disable 2FA authentication.',
      operation: async () => {
        await auth.api.disableTwoFactor({
          body: { password },
          headers: this._headers,
        });
      },
      toErrorPayload: this.handleError,
    });
  }

  enable2FA(password: string, sudoToken?: string): Promise<Enable2FAResult> {
    return this._executor.runWithSudo({
      actorId: this._actor.id,
      token: sudoToken,
      invalidTokenMessage:
        'You must re-authenticate to enable 2FA authentication.',
      operation: () => {
        this._userPolicy.assertCanEnable2FA();

        return auth.api.enableTwoFactor({
          body: { password },
          headers: this._headers,
        });
      },
      toErrorPayload: this.handleError,
    });
  }

  generateBackUpCodes({
    totpCode,
    password,
    trustDevice,
  }: GenerateBackUpCodesInput): Promise<GenerateBackUpCodesResult> {
    return this._executor.runSafely(async () => {
      await auth.api.verifyTOTP({
        body: { code: totpCode, trustDevice },
        headers: this._headers,
      });

      const data = await auth.api.generateBackupCodes({
        body: { password },
        headers: this._headers,
      });

      return { backupCodes: data.backupCodes };
    }, this.handleError);
  }

  private handleError(error: unknown): { message: string } {
    return { message: getErrorMessage(error) };
  }
}
