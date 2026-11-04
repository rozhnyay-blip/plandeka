const TOKEN_CHARACTERS = /^[A-Za-z0-9._~+\/=-]+$/;
const PLACEHOLDER = /^(?:YOUR[_-]?TOKEN|TOKEN[_-]?HERE|EXAMPLE[_-]?TOKEN|Bearer)$/i;

/**
 * Accept a token or one explicit credential copied from the CRM setup example.
 * Never guess between multiple credentials, accept a URL as a token, or log input.
 */
export function normalizeMoyeToken(value?: string): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  const usable = (token: string) =>
    TOKEN_CHARACTERS.test(token) && !PLACEHOLDER.test(token);
  const plain = raw.replace(/^Bearer\s+/i, "");
  if (usable(plain)) return plain;
  const quoted = plain.match(/^(["'`])([A-Za-z0-9._~+\/=-]+)\1$/)?.[2];
  if (quoted && usable(quoted)) return quoted;

  const patterns = [
    /["']?Authorization["']?\s*:\s*["']?\s*Bearer\s+([A-Za-z0-9._~+\/=-]+)/gi,
    /MOYE_CRM_TOKEN\s*=\s*["']([A-Za-z0-9._~+\/=-]+)["']/g,
  ];
  const candidates = [
    ...new Set(patterns.flatMap((pattern) =>
      Array.from(raw.matchAll(pattern), (match) => match[1]),
    )),
  ];
  return candidates.length === 1 && usable(candidates[0]) ? candidates[0] : null;
}
