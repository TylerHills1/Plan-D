const SEEN_KEY = 'pland_onboarding_v1_seen';
const PREVIEW_PARAM = 'onboarding';

export function shouldShowOnboarding(): boolean {
  if (new URLSearchParams(window.location.search).get(PREVIEW_PARAM) === '1') return true;
  try {
    return window.localStorage.getItem(SEEN_KEY) !== 'true';
  } catch {
    return true;
  }
}

export function markOnboardingSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, 'true');
  } catch {
    // Storage unavailable (private mode, quota): onboarding may show again next launch.
  }
}
