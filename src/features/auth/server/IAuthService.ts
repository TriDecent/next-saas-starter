import type { Session, User } from '@/generated/prisma/client';
import type {
  AuthMutationResult,
  SignInResult,
  SignUpResult,
} from './auth-dtos';

export interface IAuthService {
  readonly actor: User | undefined;
  readonly currentSession: Session | undefined;

  signIn(params: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<SignInResult>;
  signUp(params: {
    name: string;
    email: string;
    password: string;
    favoriteNumber: number;
  }): Promise<SignUpResult>;
  requestResetPassword(params: {
    email: string;
    redirectTo: string;
  }): Promise<AuthMutationResult>;
  resetPassword(token: string, newPassword: string): Promise<AuthMutationResult>;
  verifyBackupCode(
    code: string,
    trustDevice?: boolean
  ): Promise<AuthMutationResult>;
  sendVerificationEmail(params: {
    email: string;
    callbackURL: string;
  }): Promise<AuthMutationResult>;
  verifyTOTP(params: {
    code: string;
    trustDevice?: boolean;
  }): Promise<AuthMutationResult>;
}
