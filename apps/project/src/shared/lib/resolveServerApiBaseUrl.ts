export interface ResolveServerApiBaseUrlInput {
  envBaseUrl?: string;
  requestHost?: string | null;
  forwardedProto?: string | null;
  allowedHosts?: string;
  vercelProductionUrl?: string;
  vercelBranchUrl?: string;
  vercelUrl?: string;
  port?: string;
}

const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);
const UNSAFE_HOST_CHARS = /[\s,/\\@?#]/;

function normalizeEnvHost(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  try {
    const parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    if (parsed.username || parsed.password || !parsed.host) {
      return null;
    }
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

function buildTrustedHostAllowlist(input: ResolveServerApiBaseUrlInput): Set<string> {
  const allowlist = new Set<string>();

  if (input.allowedHosts) {
    for (const entry of input.allowedHosts.split(',')) {
      const normalized = normalizeEnvHost(entry);
      if (normalized) {
        allowlist.add(normalized);
      }
    }
  }

  for (const vercelHost of [
    input.vercelProductionUrl,
    input.vercelBranchUrl,
    input.vercelUrl,
  ]) {
    const normalized = normalizeEnvHost(vercelHost);
    if (normalized) {
      allowlist.add(normalized);
    }
  }

  return allowlist;
}

function parseTrustedRequestHost(
  requestHost: string | null | undefined,
  allowlist: ReadonlySet<string>,
): { host: string; isLoopback: boolean } | null {
  if (!requestHost || UNSAFE_HOST_CHARS.test(requestHost)) {
    return null;
  }

  try {
    const parsed = new URL(`http://${requestHost}`);
    if (
      parsed.username !== '' ||
      parsed.password !== '' ||
      parsed.pathname !== '/' ||
      parsed.search !== '' ||
      parsed.hash !== '' ||
      !parsed.host
    ) {
      return null;
    }

    const host = parsed.host.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();
    const isLoopback = LOOPBACK_HOSTNAMES.has(hostname);

    if (!isLoopback && !allowlist.has(host) && !allowlist.has(hostname)) {
      return null;
    }

    return { host, isLoopback };
  } catch {
    return null;
  }
}

function resolveProtocol(
  forwardedProto: string | null | undefined,
  isLoopback: boolean,
): 'http' | 'https' {
  const candidate = forwardedProto?.split(',')[0]?.trim().toLowerCase();
  if (candidate === 'http' || candidate === 'https') {
    return candidate;
  }
  return isLoopback ? 'http' : 'https';
}

function resolvePort(port: string | undefined): string {
  if (port && /^\d+$/.test(port)) {
    const numeric = Number(port);
    if (numeric >= 1 && numeric <= 65535) {
      return String(numeric);
    }
  }
  return '3000';
}

/**
 * Resolves the server-side API base URL while rejecting untrusted Host headers (SSRF guard).
 */
export function resolveServerApiBaseUrl(input: ResolveServerApiBaseUrlInput): string {
  const trimmedEnvBase = input.envBaseUrl?.trim();
  if (trimmedEnvBase) {
    let parsed: URL;
    try {
      parsed = new URL(trimmedEnvBase);
    } catch {
      throw new Error('API_BASE_URL must be a valid http or https URL.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('API_BASE_URL must use http or https protocol.');
    }
    return parsed.toString().replace(/\/+$/, '');
  }

  const allowlist = buildTrustedHostAllowlist(input);
  const trustedHost = parseTrustedRequestHost(input.requestHost, allowlist);

  if (trustedHost) {
    const proto = resolveProtocol(input.forwardedProto, trustedHost.isLoopback);
    return `${proto}://${trustedHost.host}/api`;
  }

  const fallbackProdHost = normalizeEnvHost(input.vercelProductionUrl);
  if (fallbackProdHost) {
    return `https://${fallbackProdHost}/api`;
  }

  const fallbackVercelHost = normalizeEnvHost(input.vercelUrl);
  if (fallbackVercelHost) {
    return `https://${fallbackVercelHost}/api`;
  }

  return `http://127.0.0.1:${resolvePort(input.port)}/api`;
}
