import type { AppRole } from '@/features/authorization';
import type { Session, User } from '@/generated/prisma/client';
import type {
  CreateAvatarUploadUrlInput,
  CreateAvatarUploadUrlResult,
  GetUserByIdResult,
  ListUsersQuery,
  ListUsersResult,
  UserMutationResult,
} from './user-dtos';

export interface IUserService {
  readonly actor: User;
  readonly currentSession: Session;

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
  updateProfile(params: {
    name?: string;
    favoriteNumber?: number;
    image?: string;
  }): Promise<UserMutationResult>;
  setRole(input: { userId: string; roles: AppRole[] }): Promise<UserMutationResult>;
}
