import type { ImageUploadInput } from '@/features/storage/create-image-upload-url';
import type { Prisma, User } from '@/generated/prisma/client';
import type { Pagination } from '@/shared/pagination';
import type { ServiceResult } from '@/shared/types';

export type ListUsersQuery = {
  page: number;
  limit: number;
  orderBy?: Prisma.UserOrderByWithRelationInput[];
  keyword?: string;
};
export type ListUsersResult = ServiceResult<ListUsersData, { message: string }>;
export type ListUsersData = { users: User[]; pagination: Pagination };
export type GetUserByIdResult = ServiceResult<User | null, { message: string }>;
export type UserMutationResult = ServiceResult<void, { message: string }>;

export type CreateAvatarUploadUrlInput = ImageUploadInput['images'][number];
export type CreateAvatarUploadUrlResult = ServiceResult<
  { url: string; key: string },
  { message: string }
>;
