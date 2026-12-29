import type { GoogleProfile } from '@auth/core/providers/google';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { verifiedProfile } from './lib/google';
import { checkedRedirect } from './lib/redirects';
import { testLoginSecret } from './lib/testLogin';

const DEV = 'https://enduring-oyster-935.eu-west-1.convex.site';
const PROD = 'https://original-caribou-742.eu-west-1.convex.site';

afterEach(() => vi.unstubAllEnvs());

describe('test login', () => {
  test('needs both the dev deployment and a secret', () => {
    vi.stubEnv('CONVEX_SITE_URL', DEV);
    vi.stubEnv('TEST_LOGIN_SECRET', '');
    expect(testLoginSecret()).toBeNull();
    vi.stubEnv('TEST_LOGIN_SECRET', 'secret');
    expect(testLoginSecret()).toBe('secret');
  });

  test('stays off in production even with a secret set', () => {
    vi.stubEnv('CONVEX_SITE_URL', PROD);
    vi.stubEnv('TEST_LOGIN_SECRET', 'secret');
    expect(testLoginSecret()).toBeNull();
  });
});

describe('Google profile', () => {
  const info = { sub: '1', name: 'A', email: 'a@example.com', picture: '', email_verified: true } as GoogleProfile;

  test('accepts only verified emails', () => {
    expect(verifiedProfile(info)).toMatchObject({ email: 'a@example.com', emailVerified: true });
    expect(() => verifiedProfile({ ...info, email_verified: false })).toThrow('not verified');
  });
});

describe('redirects', () => {
  test('only the configured sites are allowed', () => {
    vi.stubEnv('SITE_URL', 'https://app.example.com');
    vi.stubEnv('EXTRA_SITE_URLS', 'https://next.example.com');
    expect(checkedRedirect('https://app.example.com/')).toBe('https://app.example.com/');
    expect(checkedRedirect('https://next.example.com/')).toBe('https://next.example.com/');
    ['https://app.example.com.evil.com/', 'https://evil.com/', '/dashboard', 'http://app.example.com/'].forEach((url) => {
      expect(() => checkedRedirect(url)).toThrow('not an allowed site');
    });
  });
});
