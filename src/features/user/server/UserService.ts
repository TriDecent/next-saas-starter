import { createSudoToken } from '@/features/auth';
import type { AppRole } from '@/features/authorization';
import { AppPolicy } from '@/features/authorization/global';
import type { IStorage } from '@/features/storage';
import { getImageExtensionFromMimeType } from '@/features/storage/create-image-upload-url';
import type { Session, User } from '@/generated/prisma/client';
import type { IAuthenticatedExecutor } from '@/infrastructure/executors';
import { auth } from '@/lib/auth';
import { R2_PREFIX, ROUTES } from '@/shared/constants';
import { buildPagination } from '@/shared/pagination';
import { getErrorMessage } from '@/shared/utils';
import type { IUserRepository } from '../repo';
import type { IUserTransformer } from './IUserTransformer';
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
import type { IUserService } from './IUserService';

type UserServiceDependencies = {
  repo: IUserRepository;
  storage: IStorage;
  transformer: IUserTransformer;
  executor: IAuthenticatedExecutor;
  actor: User;
  currentSession: Session;
  headers: Headers;
};

export class UserService implements IUserService {
  private readonly _repo: IUserRepository;
  private readonly _storage: IStorage;
  private readonly _transformer: IUserTransformer;
  private readonly _executor: IAuthenticatedExecutor;
  private readonly _actor: User;
  private readonly _currentSession: Session;
  private readonly _headers: Headers;

  private readonly _userPolicy: ReturnType<typeof AppPolicy.getUserPolicyFor>;
  private readonly _rolePolicy: ReturnType<typeof AppPolicy.getRolePolicyFor>;

  constructor({
    repo,
    storage,
    transformer,
    executor,
    actor,
    currentSession,
    headers,
  }: UserServiceDependencies) {
    this._repo = repo;
    this._storage = storage;
    this._transformer = transformer;
    this._executor = executor;
    this._actor = actor;
    this._currentSession = currentSession;
    this._headers = headers;
    this._userPolicy = AppPolicy.getUserPolicyFor(this._actor);
    this._rolePolicy = AppPolicy.getRolePolicyFor(this._actor);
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

  createAvatarUploadUrl(
    input: CreateAvatarUploadUrlInput
  ): Promise<CreateAvatarUploadUrlResult> {
    return this._executor.runSafely(async () => {
      const ext = getImageExtensionFromMimeType(input.mimeType);
      const key = encodeURI(`${R2_PREFIX.avatar}/${this.actor.id}.${ext}`);
      const result = await this._storage.createSignedUploadUrl({
        contentLength: input.contentLength,
        contentType: input.mimeType,
        key,
      });

      if (result.type === 'error') throw new Error(result.payload.message);

      return { ...result.payload, key };
    }, this.handleError);
  }

  async getUserById(id: User['id']): Promise<GetUserByIdResult> {
    return this._executor.runSafely(async () => {
      const user = await this._repo.getUserById(id);

      if (!user) return user;

      this._userPolicy.assertCanRead(user);

      return this._transformer.enrichAvatar(user);
    }, this.handleError);
  }

  async *getUsersForExport(): AsyncGenerator<User> {
    // ! This is intentional; we'll let the outer pipeline catch the error
    this._userPolicy.assertCanExportUsers();

    const batchSize = 100;

    yield* this._repo.iterateUsers({ batchSize });
  }

  listUsers({
    page,
    limit,
    orderBy,
    keyword,
  }: ListUsersQuery): Promise<ListUsersResult> {
    return this._executor.runSafely(async () => {
      this._userPolicy.assertCanList();

      const offset = (page - 1) * limit;
      const { data: users, total } = await this._repo.getUsers(
        offset,
        limit,
        orderBy,
        keyword
      );

      return {
        users: await this._transformer.enrichAvatars(users),
        pagination: buildPagination({
          currentPage: page,
          limit,
          totalItems: total,
        }),
      };
    }, this.handleError);
  }

  toggleBanStatus(userId: User['id']): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      this._userPolicy.assertCanBan();

      const target = await this.retrieveUserOrFail(userId);
      this._userPolicy.assertCanBan(target);

      if (target.banned) {
        await auth.api.unbanUser({
          body: { userId },
          headers: this._headers,
        });
        return;
      }

      await auth.api.banUser({
        body: { userId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  revokeUser(userId: User['id']): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      this._userPolicy.assertCanRevoke();

      const target = await this.retrieveUserOrFail(userId);
      this._userPolicy.assertCanRevoke(target);

      await auth.api.revokeUserSessions({
        body: { userId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  deleteUser(userId: User['id']): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      this._userPolicy.assertCanDelete();

      const target = await this.retrieveUserOrFail(userId);
      this._userPolicy.assertCanDelete(target);

      await auth.api.removeUser({
        body: { userId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  impersonateUser(userId: User['id']): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      this._userPolicy.assertCanImpersonate();

      const target = await this.retrieveUserOrFail(userId);
      this._userPolicy.assertCanImpersonate(target);

      await auth.api.impersonateUser({
        body: { userId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  stopImpersonate(): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      await auth.api.stopImpersonating({ headers: this._headers });
    }, this.handleError);
  }

  // deleteAccount handles two cases:
  // - No token: send confirmation email
  // - With token: perform account deletion

  // Note: Better Auth does not provide
  //       a separate method for sending only
  //       delete account verification
  async deleteAccount(token?: string): Promise<void> {
    try {
      await auth.api.deleteUser({
        headers: this._headers,
        body: { token, callbackURL: ROUTES.auth.href },
      });

      if (token) await auth.api.signOut({ headers: this._headers }); // prevent client session cache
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

      if (this.actor.twoFactorEnabled && totp) {
        await auth.api.verifyTOTP({
          body: { code: totp },
          headers: this._headers,
        });
      }

      const sudoToken = await createSudoToken(this.actor.id);
      return { sudoToken };
    }, this.handleError);
  }

  updateProfile({
    name,
    favoriteNumber,
    image,
  }: {
    name?: string;
    favoriteNumber?: number;
    image?: string;
  }): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      await auth.api.updateUser({
        body: { name, favoriteNumber, image },
        headers: this._headers,
      });
    }, this.handleError);
  }

  changeEmail(
    { newEmail, callbackURL }: { newEmail: string; callbackURL: string },
    sudoToken?: string
  ): Promise<UserMutationResult> {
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
  ): Promise<UserMutationResult> {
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
    params: {
      currentPassword: string;
      newPassword: string;
      revokeOtherSessions?: boolean;
    },
    sudoToken?: string
  ): Promise<UserMutationResult> {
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
  ): Promise<UserMutationResult> {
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
  }: {
    totpCode: string;
    password: string;
    trustDevice?: boolean;
  }): Promise<GenerateBackUpCodesResult> {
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

  async setRole({
    userId,
    roles,
  }: {
    userId: string;
    roles: AppRole[];
  }): Promise<UserMutationResult> {
    return this._executor.runSafely(async () => {
      for (const role of roles)
        this._rolePolicy.assertCanAssignRole({ name: role });

      this._userPolicy.assertCanSetRole();

      const target = await this.retrieveUserOrFail(userId);
      this._userPolicy.assertCanSetRole(target);

      await auth.api.setRole({
        body: { userId, role: roles },
        headers: this._headers,
      });
    }, this.handleError);
  }

  private async retrieveUserOrFail(userId: User['id']): Promise<User> {
    const response = await this.getUserById(userId);

    if (response.type === 'error') throw new Error(response.payload.message);
    if (!response.payload) throw new Error('User not found.');

    return response.payload;
  }

  private handleError(error: unknown): { message: string } {
    return { message: getErrorMessage(error) };
  }
}
