import type { AppRole } from '@/features/authorization';
import type { Session, User } from '@/generated/prisma/client';
import type { auth } from '@/lib/auth';
import type {
  AuthenticatePriorResult,
  CreateAvatarUploadUrlInput,
  CreateAvatarUploadUrlResult,
  Enable2FAResult,
  GenerateBackUpCodesResult,
  GetUserByIdResult,
  ListUsersQuery,
  ListUsersResult,
  UserMutationResult,
} from './user-dtos';

export interface IUserService {
  readonly actor: User;
  readonly currentSession: Session;

  listMyAccounts(): ReturnType<typeof auth.api.listUserAccounts>;
  listMyPasskey(): ReturnType<typeof auth.api.listPasskeys>;
  listMySessions(): ReturnType<typeof auth.api.listSessions>;
  createAvatarUploadUrl(
    input: CreateAvatarUploadUrlInput
  ): Promise<CreateAvatarUploadUrlResult>;
  getUserById(id: User['id']): Promise<GetUserByIdResult>;
  getUsersForExport(): AsyncGenerator<User>;
  listUsers(query: ListUsersQuery): Promise<ListUsersResult>;
  toggleBanStatus(userId: User['id']): Promise<UserMutationResult>;
  revokeUser(userId: User['id']): Promise<UserMutationResult>;
  deleteUser(userId: User['id']): Promise<UserMutationResult>;
  impersonateUser(userId: User['id']): Promise<UserMutationResult>;
  stopImpersonate(): Promise<UserMutationResult>;
  deleteAccount(token?: string): Promise<void>;
  revokeSessionWithToken(token: string): Promise<void>;
  authenticatePrior(
    password: string,
    totp?: string
  ): Promise<AuthenticatePriorResult>;
  updateProfile(params: {
    name?: string;
    favoriteNumber?: number;
    image?: string;
  }): Promise<UserMutationResult>;
  changeEmail(
    params: { newEmail: string; callbackURL: string },
    sudoToken?: string
  ): Promise<UserMutationResult>;
  deletePasskey(
    passkeyId: string,
    sudoToken?: string
  ): Promise<UserMutationResult>;
  changePassword(
    params: {
      currentPassword: string;
      newPassword: string;
      revokeOtherSessions?: boolean;
    },
    sudoToken?: string
  ): Promise<UserMutationResult>;
  disable2FA(password: string, sudoToken?: string): Promise<UserMutationResult>;
  enable2FA(password: string, sudoToken?: string): Promise<Enable2FAResult>;
  generateBackUpCodes(input: {
    totpCode: string;
    password: string;
    trustDevice?: boolean;
  }): Promise<GenerateBackUpCodesResult>;
  setRole(input: { userId: string; roles: AppRole[] }): Promise<UserMutationResult>;
}
