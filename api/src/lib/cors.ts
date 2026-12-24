const PREVIEW_ORIGIN_PATTERN = /^https:\/\/([a-z0-9-]+\.)*plan-d\.pages\.dev$/;

export function isAllowedOrigin(origin: string, appOrigin: string | undefined): boolean {
  if (appOrigin && origin === appOrigin) return true;
  return PREVIEW_ORIGIN_PATTERN.test(origin);
}
