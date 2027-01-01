import { exportJWK, generateKeyPair } from 'jose';

const { privateKey, publicKey } = await generateKeyPair('ES256', {
  extractable: true,
});

const encodeJwk = async (key: Parameters<typeof exportJWK>[0]) =>
  Buffer.from(JSON.stringify(await exportJWK(key)), 'utf-8').toString('base64');

const [sudoPrivateKey, sudoPublicKey] = await Promise.all([
  encodeJwk(privateKey),
  encodeJwk(publicKey),
]);

Object.assign(process.env, {
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  BETTER_AUTH_SECRET: 'test-better-auth-secret-key-for-vitest',
  BETTER_AUTH_URL: 'http://localhost:3000',
  ARCJET_KEY: 'ajkey_test_placeholder',
  GITHUB_CLIENT_ID: 'test-github-client-id',
  GITHUB_CLIENT_SECRET: 'test-github-client-secret',
  DISCORD_CLIENT_ID: 'test-discord-client-id',
  DISCORD_CLIENT_SECRET: 'test-discord-client-secret',
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
  X_CLIENT_ID: 'test-x-client-id',
  X_CLIENT_SECRET: 'test-x-client-secret',
  RESEND_API_KEY: 're_test_placeholder',
  RESEND_FROM_EMAIL: 'no-reply@example.test',
  NEXT_PUBLIC_BASE_URL: 'http://localhost:3000',
  SUDO_CLIENT_ACTION_PUBLIC_KEY: sudoPublicKey,
  SUDO_CLIENT_ACTION_PRIVATE_KEY: sudoPrivateKey,
  ISSUER: 'identity-hub-test',
  STRIPE_SECRET_KEY: 'sk_test_placeholder',
  STRIPE_PUBLISHABLE_KEY: 'pk_test_placeholder',
  STRIPE_WEBHOOK_SECRET: 'whsec_test_placeholder',
  STRIPE_STANDARD_SUBSCRIPTION_MONTHLY_PRICE_ID: 'price_standard_monthly_test',
  STRIPE_STANDARD_SUBSCRIPTION_YEARLY_PRICE_ID: 'price_standard_yearly_test',
  STRIPE_PRO_SUBSCRIPTION_MONTHLY_PRICE_ID: 'price_pro_monthly_test',
  STRIPE_PRO_SUBSCRIPTION_YEARLY_PRICE_ID: 'price_pro_yearly_test',
  STRIPE_ENTERPRISE_SUBSCRIPTION_MONTHLY_PRICE_ID:
    'price_enterprise_monthly_test',
  STRIPE_ENTERPRISE_SUBSCRIPTION_YEARLY_PRICE_ID:
    'price_enterprise_yearly_test',
  PASSKEY_RP_ID: 'localhost',
  PASSKEY_RP_NAME: 'Identity Hub Test',
  PASSKEY_ORIGIN: 'http://localhost:3000',
  R2_TOKEN_VALUE: 'test-r2-token',
  R2_ACCESS_KEY_ID: 'test-r2-access-key',
  R2_SECRET_ACCESS_KEY: 'test-r2-secret-key',
  R2_ENDPOINT: 'https://r2.example.test',
  R2_BUCKET_NAME: 'identity-hub-test-bucket',
  R2_UPLOAD_URL_EXPIRES_IN_SECONDS: '300',
  R2_DOWNLOAD_URL_EXPIRES_IN_SECONDS: '300',
});
