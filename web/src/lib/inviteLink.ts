const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;
const INVITE_PATH_PATTERN = /\/invite\/([A-Za-z0-9_-]{16,128})(?:[/?#]|$)/;

export function parseInviteToken(input: string): string | null {
  const value = input.trim();
  const fromPath = INVITE_PATH_PATTERN.exec(value);
  if (fromPath) return fromPath[1] ?? null;
  return TOKEN_PATTERN.test(value) ? value : null;
}

export function inviteUrl(token: string): string {
  return `${window.location.origin}/invite/${token}`;
}
