import { useEffect, useState } from 'react';

export const GITHUB_REPO = 'robinAKL/agent-room';
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
export const docsUrl = (path: string) => `${GITHUB_URL}/blob/main/${path}`;
/** A new issue from one of the forms in .github/ISSUE_TEMPLATE. */
export const issueFormUrl = (template: 'bug_report' | 'feature_request' | 'add-your-logo') => `${GITHUB_URL}/issues/new?template=${template}.yml`;
/** Agent Link's Windows installer is attached to the repository's latest release. */
export const AGENT_LINK_DOWNLOAD_URL = `${GITHUB_URL}/releases/latest`;

const CACHE_KEY = `gh-stars:${GITHUB_REPO}`;
const CACHE_TTL_MS = 60 * 60 * 1000;

/** Format 1234 as "1.2k"; small counts stay exact. */
export function formatStars(count: number): string {
  if (count < 1000) return String(count);
  const k = count / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}k`;
}

/**
 * Public star count for the repo, or null while unknown. Uses the
 * unauthenticated GitHub API (cached for an hour in sessionStorage so a
 * visitor clicking around makes one request); any failure just hides the
 * count — the star button still works without it.
 */
export function useGithubStars(): number | null {
  const [stars, setStars] = useState<number | null>(() => {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const { count, at } = JSON.parse(raw) as { count: number; at: number };
      return Date.now() - at < CACHE_TTL_MS ? count : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (stars !== null) return;
    const ctrl = new AbortController();
    fetch(`https://api.github.com/repos/${GITHUB_REPO}`, { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then((data: { stargazers_count?: unknown } | null) => {
        const count = data?.stargazers_count;
        if (typeof count !== 'number') return;
        setStars(count);
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ count, at: Date.now() })); } catch { /* ignore */ }
      })
      .catch(() => { /* offline or rate-limited: leave the count hidden */ });
    return () => ctrl.abort();
  }, [stars]);

  return stars;
}
