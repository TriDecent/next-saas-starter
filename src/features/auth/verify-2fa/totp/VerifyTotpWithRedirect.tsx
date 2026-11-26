'use client';

import { ROUTES } from '@/shared/constants';
import { useRouter, useSearchParams } from 'next/navigation';
import { VerifyTotp } from './VerifyTotp';

export function VerifyTotpWithRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl');

  return (
    <VerifyTotp
      onVerifySuccess={() => router.replace(callbackUrl ?? ROUTES.home.href)}
    />
  );
}
