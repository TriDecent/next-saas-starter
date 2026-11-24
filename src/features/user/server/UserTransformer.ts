import type { IStorage } from '@/features/storage';
import type { User } from '@/generated/prisma/client';
import type { IUserTransformer } from './IUserTransformer';

export class UserTransformer implements IUserTransformer {
  constructor(private readonly _storage: IStorage) {}

  async enrichAvatars<T extends User>(users: Iterable<T>): Promise<T[]> {
    return Promise.all(
      Iterator.from(users).map(user => this.enrichAvatar(user))
    );
  }

  async enrichAvatar<T extends User>(user: T): Promise<T> {
    if (!user.image) return user;

    console.log('enrichAvatar', user.image);

    const createResult = await this._storage.createSignedDownloadUrl({
      key: user.image,
    });
    if (createResult.type === 'error') return user;

    return { ...user, image: createResult.payload.url };
  }
}
