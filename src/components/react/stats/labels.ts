/** Plain names for the codes the stats API answers with. Anything unknown is shown as it came. */

/** Referring sites by host, and the Android apps that send a referrer of their own (`app:<package>`). */
const HOSTS: Record<string, string> = {
  'google.com': 'Google',
  'bing.com': 'Bing',
  'duckduckgo.com': 'DuckDuckGo',
  'search.brave.com': 'Brave Search',
  'kagi.com': 'Kagi',
  'ecosia.org': 'Ecosia',
  'yandex.ru': 'Yandex',
  'yandex.com': 'Yandex',
  'baidu.com': 'Baidu',
  'search.yahoo.com': 'Yahoo',
  'news.ycombinator.com': 'Hacker News',
  'lobste.rs': 'Lobsters',
  'reddit.com': 'Reddit',
  'old.reddit.com': 'Reddit',
  'out.reddit.com': 'Reddit',
  'github.com': 'GitHub',
  'gist.github.com': 'GitHub',
  'x.com': 'X',
  't.co': 'X',
  'twitter.com': 'X',
  'bsky.app': 'Bluesky',
  'mastodon.social': 'Mastodon',
  'discord.com': 'Discord',
  'linkedin.com': 'LinkedIn',
  'lnkd.in': 'LinkedIn',
  'facebook.com': 'Facebook',
  'l.facebook.com': 'Facebook',
  'lm.facebook.com': 'Facebook',
  'm.facebook.com': 'Facebook',
  'instagram.com': 'Instagram',
  'l.instagram.com': 'Instagram',
  'youtube.com': 'YouTube',
  't.me': 'Telegram',
  'web.telegram.org': 'Telegram',
  'chatgpt.com': 'ChatGPT',
  'perplexity.ai': 'Perplexity',
  'claude.ai': 'Claude',
  'gemini.google.com': 'Gemini',
};

const APPS: Record<string, string> = {
  'org.telegram.messenger': 'Telegram',
  'org.thunderdog.challegram': 'Telegram',
  'com.discord': 'Discord',
  'com.reddit.frontpage': 'Reddit',
  'com.twitter.android': 'X',
  'com.slack': 'Slack',
  'com.Slack': 'Slack',
  'com.whatsapp': 'WhatsApp',
  'org.thoughtcrime.securesms': 'Signal',
  'com.instagram.android': 'Instagram',
  'com.facebook.katana': 'Facebook',
  'com.facebook.orca': 'Messenger',
  'com.linkedin.android': 'LinkedIn',
  'org.joinmastodon.android': 'Mastodon',
  'xyz.blueskyweb.app': 'Bluesky',
  'com.google.android.gm': 'Gmail',
  'com.google.android.googlequicksearchbox': 'the Google app',
  'com.google.android.apps.messaging': 'Google Messages',
  'com.microsoft.teams': 'Teams',
  'com.github.android': 'GitHub',
  'com.openai.chatgpt': 'ChatGPT',
};

/** The tags in share links (`?s=…`) this page hands out, with their names. */
export const SHARE_TAGS: { tag: string; name: string }[] = [
  { tag: 'discord', name: 'Discord' },
  { tag: 'x', name: 'X' },
  { tag: 'reddit', name: 'Reddit' },
  { tag: 'bluesky', name: 'Bluesky' },
  { tag: 'mastodon', name: 'Mastodon' },
  { tag: 'github', name: 'GitHub' },
  { tag: 'hackernews', name: 'Hacker News' },
  { tag: 'email', name: 'email' },
];

/** One line per source row: what to call it, and in small print where that name came from. */
export function sourceLabel(source: string, referrer: string): { name: string; note: string } {
  if (source) return { name: source, note: `tag ?s=${source}` };
  if (referrer.startsWith('app:')) {
    const pkg = referrer.slice(4);
    return { name: APPS[pkg] ?? pkg, note: 'android app' };
  }
  if (referrer) {
    const host = referrer.replace(/^www\./, '');
    // google.de, google.co.uk: all Google.
    const google = /^google\.[a-z.]+$/.test(host) ? 'Google' : undefined;
    return { name: HOSTS[host] ?? google ?? host, note: host };
  }
  return { name: 'direct or unknown', note: 'apps, bookmarks, typed' };
}

export const CLASS_NAMES: Record<string, string> = {
  ai: 'AI crawlers and assistants',
  search: 'search engines',
  preview: 'link previews',
  feed: 'feed readers',
  seo: 'SEO crawlers',
  monitor: 'uptime monitors',
  tool: 'scripts and tools',
  automated: 'automated browsers',
  bot: 'other bots',
  person: 'people fetching files directly',
};

export const className = (name: string) => CLASS_NAMES[name] ?? name;

const KIND_NAMES: Record<string, string> = {
  page: 'pages',
  markdown: 'Markdown copies',
  feed: 'feed',
  llms: 'llms.txt',
  missing: 'missing pages',
};

export const kindName = (kind: string) => KIND_NAMES[kind] ?? kind;

/** The interactions, in the order they're listed, with what their detail means. */
export const EVENT_GROUPS: { name: string; title: string; detail: string }[] = [
  { name: 'share', title: 'shares', detail: 'how' },
  { name: 'out', title: 'links followed out', detail: 'to' },
  { name: 'mail', title: 'mail links', detail: 'which' },
  { name: 'rss', title: 'feed links', detail: 'which' },
  { name: 'copy', title: 'copies', detail: 'what' },
  { name: 'toc', title: 'contents clicks', detail: 'heading' },
  { name: 'anchor', title: 'heading links', detail: 'heading' },
  { name: 'figure', title: 'figures used', detail: 'figure' },
  { name: 'next', title: 'cards to another post followed', detail: 'which' },
  { name: 'vote', title: 'votes', detail: 'which way' },
  { name: 'comment', title: 'comments written', detail: 'kind' },
  { name: 'theme', title: 'theme switches', detail: 'which' },
  { name: 'search-none', title: 'searches that found nothing', detail: 'searched for' },
  { name: 'search-left', title: 'searches left without opening a result', detail: 'searched for' },
  { name: 'search', title: 'searches that opened a result', detail: 'searched for' },
];

/** How a recent row arrived, as words. */
export function arrival(row: { nav: string | null; source: string | null; referrer: string | null }): string {
  if (row.nav === 'in') return 'internal';
  if (row.nav === 'reload') return 'reload';
  if (row.nav === 'back') return 'back';
  if (row.source || row.referrer) return sourceLabel(row.source ?? '', row.referrer ?? '').name;
  return row.nav === 'new' ? 'direct' : '';
}
