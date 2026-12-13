import { useMemo, useState } from 'react';
import type { ActionId, CommandResult } from '@/lib/search';

interface Options {
  email: string;
  rssUrl: string;
  links: { label: string; href: string }[];
}

/** How long "Copied" shows in place of "Copy email address". */
const CONFIRMATION_MS = 1400;

/** The menu's actions and outside links, and a way to run an action. */
export function useCommands({ email, rssUrl, links }: Options) {
  const [copied, setCopied] = useState(false);

  const commands = useMemo<CommandResult[]>(
    () => [
      { kind: 'action', action: 'theme', key: 'action:theme', title: 'switch light or dark theme', score: 0 },
      {
        kind: 'action',
        action: 'email',
        key: 'action:email',
        title: 'copy email address',
        detail: email,
        confirmation: copied ? 'copied' : undefined,
        score: 0,
      },
      ...links.map((link): CommandResult => ({ kind: 'link', key: `link:${link.label}`, title: link.label.toLowerCase(), href: link.href, feed: false, score: 0 })),
      { kind: 'link', key: 'link:rss', title: 'rss feed', href: rssUrl, feed: true, score: 0 },
    ],
    [email, links, rssUrl, copied],
  );

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), CONFIRMATION_MS);
    } catch {
      // No clipboard (an insecure page, or permission denied), so open a mail client instead.
      window.location.href = `mailto:${email}`;
    }
  };

  const run = (action: ActionId) => {
    if (action === 'theme') window.__toggleTheme();
    else void copyEmail();
  };

  return { commands, run };
}
