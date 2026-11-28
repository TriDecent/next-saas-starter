import type { Session, User } from '@/generated/prisma/client';
import type { IBaseExecutor } from '@/infrastructure/executors';
import { auth } from '@/lib/auth';
import { ROUTES } from '@/shared/constants';
import { getErrorMessage } from '@/shared/utils';
import { APIError } from 'better-auth';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import type {
  AuthMutationResult,
  SignInResult,
  SignUpResult,
} from './auth-dtos';
import type { IAuthService } from './IAuthService';

type AuthServiceDependencies = {
  executor: IBaseExecutor;
  headers: Headers;
  actor?: User;
  currentSession?: Session;
};

export class AuthService implements IAuthService {
  private readonly _executor: IBaseExecutor;
  private readonly _headers: Headers;
  private readonly _actor?: User;
  private readonly _currentSession?: Session;

  constructor({
    executor,
    headers,
    actor,
    currentSession,
  }: AuthServiceDependencies) {
    this._executor = executor;
    this._headers = headers;
    this._actor = actor;
    this._currentSession = currentSession;
  }

  get actor() {
    return this._actor;
  }

  get currentSession() {
    return this._currentSession;
  }

  async signIn({
    email,
    password,
    rememberMe,
  }: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<SignInResult> {
    return this._executor.runSafely(
      async () => {
        const response = await auth.api.signInEmail({
          headers: this._headers,
          body: { email, password, rememberMe },
        });

        if (!('twoFactorRedirect' in response)) return {};

        return { redirect: this.get2FARedirectUrl() };
      },
      error => {
        if (isRedirectError(error)) throw error;

        if (
          error instanceof APIError &&
          error.status === 'FORBIDDEN' &&
          error.statusCode === 403
        ) {
          return {
            status: 'EMAIL_NOT_VERIFIED',
            email: email,
            message: error.message,
          };
        }

        return this.handleError(error);
      }
    );
  }

  signUp(params: {
    name: string;
    email: string;
    password: string;
    favoriteNumber: number;
  }): Promise<SignUpResult> {
    return this._executor.runSafely(async () => {
      const { user } = await auth.api.signUpEmail({
        headers: this._headers,
        body: { ...params, welcomeSent: false },
      });

      return { name: user.name, email: user.email };
    }, this.handleError);
  }

  requestResetPassword({
    email,
    redirectTo,
  }: {
    email: string;
    redirectTo: string;
  }): Promise<AuthMutationResult> {
    return this._executor.runSafely(async () => {
      await auth.api.requestPasswordReset({ body: { email, redirectTo } });
    }, this.handleError);
  }

  resetPassword(
    token: string,
    newPassword: string
  ): Promise<AuthMutationResult> {
    return this._executor.runSafely(async () => {
      await auth.api.resetPassword({
        headers: this._headers,
        body: { token, newPassword },
      });
    }, this.handleError);
  }

  verifyBackupCode(
    code: string,
    trustDevice?: boolean
  ): Promise<AuthMutationResult> {
    return this._executor.runSafely(async () => {
      // Format code: XXXXX-XXXXX
      const formattedCode = code.slice(0, 5) + '-' + code.slice(5);

      await auth.api.verifyBackupCode({
        headers: this._headers,
        body: { code: formattedCode, trustDevice },
      });
    }, this.handleError);
  }

  async sendVerificationEmail({
    email,
    callbackURL,
  }: {
    email: string;
    callbackURL: string;
  }): Promise<AuthMutationResult> {
    return this._executor.runSafely(async () => {
      if (this._actor && this._actor.email !== email)
        throw new Error(
          'You can only send verification emails to your own email.'
        );

      await auth.api.sendVerificationEmail({
        body: { email, callbackURL },
      });
    }, this.handleError);
  }

  verifyTOTP({
    code,
    trustDevice,
  }: {
    code: string;
    trustDevice?: boolean;
  }): Promise<AuthMutationResult> {
    return this._executor.runSafely(async () => {
      await auth.api.verifyTOTP({
        body: { code, trustDevice },
        headers: this._headers,
      });
    }, this.handleError);
  }

  private get2FARedirectUrl(): string {
    const requestReferer = this._headers.get('referer');
    const requestUrl = requestReferer ? new URL(requestReferer) : undefined;
    const hasCallbackUrl = requestUrl?.searchParams.has('callbackUrl');

    return hasCallbackUrl
      ? `${ROUTES.auth.nested['verify-2fa'].href}?${requestUrl!.searchParams.toString()}`
      : ROUTES.auth.nested['verify-2fa'].href;
  }

  private handleError(error: unknown): { message: string } {
    return { message: getErrorMessage(error) };
  }
}
