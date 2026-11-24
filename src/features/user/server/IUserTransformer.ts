import type { User } from '@/generated/prisma/client';

export interface IUserTransformer {
  enrichAvatar<T extends User>(user: T): Promise<T>;
  enrichAvatars<T extends User>(users: Iterable<T>): Promise<T[]>;
}
