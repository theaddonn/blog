// Secrets aren't in wrangler.jsonc, so `wrangler types` only knows them from a local .dev.vars.
// Declared here too, so the Worker type-checks without one (in CI). Set with `wrangler secret put`.
interface Env {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  DISCORD_CLIENT_ID: string;
  DISCORD_CLIENT_SECRET: string;
  IP_SALT: string;
  /** Lets a program read /api/stats without signing in. Optional: without it only the author's sign-in works. */
  STATS_TOKEN?: string;
  /** Local only: skip checking that a post exists, as dist/ may be older than the posts. */
  SKIP_POST_CHECK: string;
}
