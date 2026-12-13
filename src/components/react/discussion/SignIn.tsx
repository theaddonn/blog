/**
 * Where the comment box goes when you're signed out: the same card, asking you to sign in. GitHub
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

  if (!github && !discord) return <p className="text-sm text-mute">Commenting is switched off for now.</p>;

  return (
    <div className="composer flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
      <p className="text-mute">What are your thoughts? Sign in to comment.</p>
      <div className="flex flex-wrap gap-2">
        {github && (
          <button type="button" className="btn" onClick={() => withAccount('github')}>
            <Brand name="github" />
            GitHub
          </button>
        )}
        {discord && (
          <button type="button" className="btn" onClick={() => withAccount('discord')}>
            <Brand name="discord" />
            Discord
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
