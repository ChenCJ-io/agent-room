import { GITHUB_URL, formatStars, useGithubStars } from '../lib/github.js';

export function GithubMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function StarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 .25a.75.75 0 01.67.42l1.88 3.8 4.2.62a.75.75 0 01.41 1.28l-3.04 2.96.72 4.18a.75.75 0 01-1.09.79L8 12.33l-3.75 1.97a.75.75 0 01-1.09-.79l.72-4.18L.84 6.37a.75.75 0 01.41-1.28l4.2-.61L7.33.67A.75.75 0 018 .25z" />
    </svg>
  );
}

/** "Star on GitHub" pill with the live star count when GitHub answers. */
export function GithubStarButton({
  label = 'Star',
  size = 'md',
  className = '',
}: {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const stars = useGithubStars();
  const pad = size === 'lg' ? 'h-12 px-5 text-[15px]' : size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-sm';
  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex items-center gap-2 rounded-lg border border-line bg-white font-semibold text-ink shadow-sm transition hover:border-line-strong hover:bg-paper-2 ${pad} ${className}`}
    >
      <GithubMark className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      <span>{label}</span>
      {stars !== null && (
        <span className="ml-0.5 inline-flex items-center gap-1 border-l border-line pl-2 tabular-nums text-ink-soft group-hover:text-ink">
          <StarIcon className="h-3.5 w-3.5 text-amber-500" />
          {formatStars(stars)}
        </span>
      )}
    </a>
  );
}
