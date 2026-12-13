/**
 * Inputs for "users reached" on the home page: stars, plus downloads of everything across all releases,
 * plus an estimate of Marketplace sales. The download numbers are refreshed at build time
 * (`src/lib/reach.ts`); the values here are the fallback, as of 2026-12-12.
 */
export const reach = {
  /** Release assets on GitHub, summed over every release of every repo in `projects.ts`. */
  releaseDownloads: 537_180,
  /** All crates published by this crates.io user, all versions. */
  cratesUser: 250396,
  crateDownloads: 63_143,
  /** PyPI packages, all-time downloads (pepy.tech). */
  pypi: ['endstone'],
  pypiDownloads: 374_302,
  /**
   * Marketplace content: the total number of ratings across the catalogue (4 add-ons and 3 worlds),
   * counted by hand from minecraftpal.com and chunk.gg on 2026-12-12. Sales are estimated from it,
   * assuming about 3% of buyers leave a rating.
   */
  marketplaceRatings: 125_612,
  ratingRate: 0.03,
};
