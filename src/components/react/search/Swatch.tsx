import type { DomainId } from '@/data/domains';

/** The coloured dot for an area. */
export function Swatch({ domain }: { domain: DomainId }) {
  return (
    <span data-domain={domain} className="inline-flex">
      <span className="swatch" />
    </span>
  );
}
