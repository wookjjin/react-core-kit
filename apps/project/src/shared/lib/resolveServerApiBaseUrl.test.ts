import { describe, expect, it } from 'vitest';
import { resolveServerApiBaseUrl } from './resolveServerApiBaseUrl';

describe('resolveServerApiBaseUrl', () => {
  it('prefers API_BASE_URL and rejects non-http(s) schemes', () => {
    expect(
      resolveServerApiBaseUrl({
        envBaseUrl: 'https://internal.api.example.com/api/',
        requestHost: 'attacker.com',
      }),
    ).toBe('https://internal.api.example.com/api');

    expect(() =>
      resolveServerApiBaseUrl({
        envBaseUrl: 'javascript:alert(1)',
      }),
    ).toThrow();

    expect(() =>
      resolveServerApiBaseUrl({
        envBaseUrl: 'file:///etc/passwd',
      }),
    ).toThrow();
  });

  it('allows loopback hosts and respects safe forwarded protocol', () => {
    expect(
      resolveServerApiBaseUrl({
        requestHost: 'localhost:3000',
      }),
    ).toBe('http://localhost:3000/api');

    expect(
      resolveServerApiBaseUrl({
        requestHost: '127.0.0.1:3100',
        forwardedProto: 'https, http',
      }),
    ).toBe('https://127.0.0.1:3100/api');
  });

  it('rejects untrusted Host headers and unsafe x-forwarded-proto injections', () => {
    expect(
      resolveServerApiBaseUrl({
        requestHost: 'attacker.com',
        forwardedProto: 'https',
      }),
    ).toBe('http://127.0.0.1:3000/api');

    expect(
      resolveServerApiBaseUrl({
        requestHost: 'localhost@attacker.com',
        vercelProductionUrl: 'react-core-kit.vercel.app',
      }),
    ).toBe('https://react-core-kit.vercel.app/api');

    expect(
      resolveServerApiBaseUrl({
        requestHost: 'localhost:3000',
        forwardedProto: 'javascript',
      }),
    ).toBe('http://localhost:3000/api');
  });

  it('accepts Vercel hosts and ALLOWED_INTERNAL_HOSTS entries', () => {
    expect(
      resolveServerApiBaseUrl({
        requestHost: 'react-core-kit.vercel.app',
        vercelProductionUrl: 'react-core-kit.vercel.app',
      }),
    ).toBe('https://react-core-kit.vercel.app/api');

    expect(
      resolveServerApiBaseUrl({
        requestHost: 'preview-123.vercel.app',
        vercelUrl: 'preview-123.vercel.app',
      }),
    ).toBe('https://preview-123.vercel.app/api');

    expect(
      resolveServerApiBaseUrl({
        requestHost: 'console.internal:8443',
        allowedHosts: 'other.internal, console.internal:8443',
        forwardedProto: 'https',
      }),
    ).toBe('https://console.internal:8443/api');
  });
});
