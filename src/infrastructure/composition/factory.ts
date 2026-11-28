'use server';

import {
  AccountSecurityService,
  AuthService,
  type IAccountSecurityService,
  type IAuthService,
} from '@/features/auth/server';
import { PrismaFeedbackRepository } from '@/features/feedback/repo';
import {
  FeedbackService,
  type IFeedbackService,
} from '@/features/feedback/server';
import { InvService, type IInvService } from '@/features/invitations/server';
import { getOrgRepo } from '@/features/organizations/repo';
import {
  OrganizationService,
  type IOrganizationService,
} from '@/features/organizations/server';
import { S3Storage, type IStorage } from '@/features/storage';
import {
  SubscriptionService,
  type ISubscriptionService,
} from '@/features/subscription/server';
import { PrismaUserRepository } from '@/features/user/repo';
import {
  UserService,
  UserTransformer,
  type IUserService,
} from '@/features/user/server';
import type { Session, User } from '@/generated/prisma/client';
import {
  AuthenticatedExecutor,
  BaseExecutor,
} from '@/infrastructure/executors';
import { auth } from '@/lib/auth';
import { ENV } from '@/lib/env';
import { s3Client } from '@/lib/s3';
import { ROUTES } from '@/shared/constants';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextRequest, NextResponse } from 'next/server';
import { cache } from 'react';

export const getUserService = cache(
  async (callbackUrl?: string): Promise<IUserService> => {
    const resolvedCallbackUrl = await resolveCallbackUrl(callbackUrl);
    const { actor, session, headers } =
      await loadUserSession(resolvedCallbackUrl);

    const storageService = await getStorageService();
    const transformer = new UserTransformer(storageService);

    return new UserService({
      repo: new PrismaUserRepository(),
      storage: storageService,
      transformer,
      executor: new AuthenticatedExecutor(),
      actor: await transformer.enrichAvatar(actor),
      currentSession: session,
      headers,
    });
  }
);

export const getAuthService = cache(async (): Promise<IAuthService> => {
  const headersList = await headers();
  const session = await auth.api.getSession({ headers: headersList });

  const actor = (session?.user ?? undefined) as User | undefined;
  const currentSession = (session?.session ?? undefined) as Session | undefined;

  const storageService = await getStorageService();
  const transformer = new UserTransformer(storageService);

  return new AuthService({
    executor: new BaseExecutor(),
    headers: headersList,
    actor: actor && (await transformer.enrichAvatar(actor)),
    currentSession,
  });
});

export const getAccountSecurityService = cache(
  async (callbackUrl?: string): Promise<IAccountSecurityService> => {
    const resolvedCallbackUrl = await resolveCallbackUrl(callbackUrl);
    const { actor, session, headers } =
      await loadUserSession(resolvedCallbackUrl);

    return new AccountSecurityService({
      executor: new AuthenticatedExecutor(),
      actor,
      currentSession: session,
      headers,
    });
  }
);

export const getOrgService = cache(
  async (callbackUrl?: string): Promise<IOrganizationService> => {
    const resolvedCallbackUrl = await resolveCallbackUrl(callbackUrl);
    const { actor, session, headers } =
      await loadUserSession(resolvedCallbackUrl);

    return new OrganizationService({
      serviceExecutor: new AuthenticatedExecutor(),
      repo: getOrgRepo(),
      actor,
      currentSession: session,
      headers,
    });
  }
);

export const getSubscriptionService = cache(
  async (callbackUrl?: string): Promise<ISubscriptionService> => {
    const resolvedCallbackUrl = await resolveCallbackUrl(callbackUrl);
    const { actor, headers } = await loadUserSession(resolvedCallbackUrl);

    return new SubscriptionService({
      actor,
      serviceExecutor: new AuthenticatedExecutor(),
      headers,
    });
  }
);

export const getInvService = cache(
  async (callbackUrl?: string): Promise<IInvService> => {
    const resolvedCallbackUrl = await resolveCallbackUrl(callbackUrl);
    const { actor, headers } = await loadUserSession(resolvedCallbackUrl);

    return new InvService({
      serviceExecutor: new AuthenticatedExecutor(),
      actor,
      headers,
    });
  }
);

const loadUserSession = cache(async (callbackUrl: string) => {
  const headersList = await headers();
  const { user, session } = await ensureSession(headersList, callbackUrl);

  // the discrepancy between `null` and `undefined`
  // in fields such as `image` and `banReason`
  // usually does not affect the logic if we only check using `if (!user.image)`.
  return {
    actor: user as User,
    session: session as Session,
    headers: headersList,
  };
});

export const getFeedbackService = cache(
  async (): Promise<IFeedbackService> =>
    new FeedbackService({
      repo: new PrismaFeedbackRepository(),
      storage: await getStorageService(),
      executor: new BaseExecutor(),
    })
);

export const getStorageService = cache(
  async (): Promise<IStorage> =>
    new S3Storage({
      client: s3Client,
      executor: new BaseExecutor(),
      config: {
        bucket: ENV.R2_BUCKET_NAME,
        signedUrlExpiresInSeconds: {
          upload: ENV.R2_UPLOAD_URL_EXPIRES_IN_SECONDS,
          download: ENV.R2_DOWNLOAD_URL_EXPIRES_IN_SECONDS,
        },
      },
    })
);

async function getFallbackCallbackUrl(): Promise<string> {
  const headerList = await headers();
  const referer = headerList.get('referer');
  if (!referer) return ROUTES.home.href;

  try {
    const url = new URL(referer);
    return url.pathname + url.search;
  } catch {
    return ROUTES.home.href;
  }
}

async function resolveCallbackUrl(callbackUrl?: string): Promise<string> {
  return callbackUrl ?? (await getFallbackCallbackUrl());
}

export const ensureSession = cache(
  async (headers: Headers, callbackUrl: string) => {
    const session = await auth.api.getSession({ headers });

    if (session) return session;

    const searchParams = new URLSearchParams({ callbackUrl });

    redirect(`${ROUTES.auth.href}?${searchParams.toString()}`);
  }
);

export const ensureSessionFromRequest = cache(
  async (request: NextRequest): Promise<NextResponse> => {
    const session = await auth.api.getSession({ headers: request.headers });

    if (session) return NextResponse.next();

    const callbackUrl = `${request.nextUrl.pathname}?${request.nextUrl.searchParams.toString()}`;
    const redirectTo = new URL(ROUTES.auth.href, request.nextUrl);
    redirectTo.searchParams.set('callbackUrl', callbackUrl.toString());

    return NextResponse.redirect(redirectTo);
  }
);
