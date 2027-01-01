import {
  createSudoToken,
  verifySudoToken,
} from '@/features/auth/authenticate-prior/sudo-mode';
import { ENV } from '@/lib/env';
import { COOKIES } from '@/shared/constants';
import { generateKeyPair, SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('sudo-mode', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates and verifies an ES256 sudo token for the matching user', async () => {
    const token = await createSudoToken('user_123');
    const verified = await verifySudoToken(token, 'user_123');

    expect(verified).not.toBeNull();
    expect(verified?.protectedHeader.alg).toBe('ES256');
    expect(verified?.payload.sub).toBe('user_123');
    expect(verified?.payload.iss).toBe(ENV.ISSUER);
    expect(verified?.payload.iat).toBeTypeOf('number');
    expect(verified?.payload.exp).toBeTypeOf('number');
    expect(verified!.payload.exp! - verified!.payload.iat!).toBe(
      COOKIES['sudo-token'].config.maxAge
    );
  });

  it('returns null when verified against a different user ID', async () => {
    const token = await createSudoToken('user_123');

    await expect(verifySudoToken(token, 'user_other')).resolves.toBeNull();
  });

  it('returns null for malformed or tampered tokens', async () => {
    await expect(verifySudoToken('not-a-jwt', 'user_123')).resolves.toBeNull();

    const token = await createSudoToken('user_123');
    const [header, payload, signature] = token.split('.');
    const tamperedSignature =
      (signature[0] === 'A' ? 'B' : 'A') + signature.slice(1);
    const tamperedToken = `${header}.${payload}.${tamperedSignature}`;

    await expect(
      verifySudoToken(tamperedToken, 'user_123')
    ).resolves.toBeNull();
  });

  it('returns null for a token signed with a different ES256 key', async () => {
    const { privateKey } = await generateKeyPair('ES256');
    const foreignToken = await new SignJWT()
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuedAt()
      .setIssuer(ENV.ISSUER)
      .setSubject('user_123')
      .setExpirationTime(`${COOKIES['sudo-token'].config.maxAge}S`)
      .sign(privateKey);

    await expect(verifySudoToken(foreignToken, 'user_123')).resolves.toBeNull();
  });

  it('returns null once the sudo token expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));

    const token = await createSudoToken('user_123');

    vi.advanceTimersByTime((COOKIES['sudo-token'].config.maxAge + 5) * 1000);

    await expect(verifySudoToken(token, 'user_123')).resolves.toBeNull();
  });
});
