/**
 * Where the comment box goes when you're signed out: a quiet grey panel (no border, so it doesn't
 * look like a field to type in) asking you to sign in. GitHub
 * and Discord open in a popup, which tells this page when it's done (`closePage` in worker/auth.ts).
 */

import { brandPaths } from '@/lib/brands';

interface Props {
  github: boolean;
  discord: boolean;
}

export function SignIn({ github, discord }: Props) {
  function withAccount(provider: 'github' | 'discord') {
    const url = `/api/auth/${provider}?back=${encodeURIComponent(location.pathname + '#comments')}`;
    // Without a popup (blocked, or a phone that opens a tab anyway) it comes back to this page.
    if (!window.open(url, 'sign-in', 'popup,width=520,height=760')) location.href = url;
  }

  if (!github && !discord) return <p className="text-sm text-mute">commenting is switched off for now.</p>;

  return (
    <div data-sign-in className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[var(--radius-box)] bg-sunken px-4 py-3">
      <p className="text-sm text-body">sign in to comment with</p>
      <div className="flex flex-wrap gap-2">
        {github && (
          <button type="button" className="btn btn-quiet bg-paper" onClick={() => withAccount('github')}>
            <Brand name="github" />
            github
          </button>
        )}
        {discord && (
          <button type="button" className="btn btn-quiet bg-paper" onClick={() => withAccount('discord')}>
            <Brand name="discord" />
            discord
          </button>
        )}
      </div>
    </div>
  );
}

function Brand({ name }: { name: keyof typeof brandPaths }) {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={brandPaths[name]} />
    </svg>
  );
}
