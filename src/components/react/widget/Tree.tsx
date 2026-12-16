import { LABEL, QUIET, series, Swatch, VALUE } from './parts';

/*
 * A hierarchy: a syntax tree, a call tree, a folder, a bone hierarchy. Indented rows joined by
 * hairlines: a trunk down the left of a node's children and a short stub into each. No folding,
 * no icons, no JS.
 */

export interface TreeNode {
  /** The node: an identifier, a file name, or words with `mono={false}`. */
  text: string;
  /** A few quiet words after it on the same line. */
  note?: string;
  /** A series colour index: a small square before the text, for the nodes the figure is about. */
  mark?: number;
  children?: readonly TreeNode[];
}

export function Tree({ label, nodes, mono = true }: { label: string; nodes: readonly TreeNode[]; mono?: boolean }) {
  return (
    <div aria-label={label} role="group">
      <Branch nodes={nodes} mono={mono} nested={false} />
    </div>
  );
}

function Branch({ nodes, mono, nested }: { nodes: readonly TreeNode[]; mono: boolean; nested: boolean }) {
  return (
    // 20px of indent per level. Divs with list roles, since a post's nested-list spacing would reach real lists.
    <div role="list" className={nested ? 'ml-5' : undefined}>
      {nodes.map((node, index) => (
        <div role="listitem" key={`${index}-${node.text}`} className="relative">
          {nested && (
            <>
              {/* The parent's trunk sits 5px in, under the middle of its mark: down past this
                  child to the next, or, for the last child, only as far as its stub. */}
              <span className={`absolute top-0 -left-3.75 w-px bg-line-strong ${index === nodes.length - 1 ? 'h-3.5' : 'h-full'}`} aria-hidden="true" />
              <span className="absolute top-3.5 -left-3.75 h-px w-3 bg-line-strong" aria-hidden="true" />
            </>
          )}
          <div className="flex min-h-7 items-center gap-2 py-1.5 leading-4">
            {node.mark !== undefined && <Swatch color={series(node.mark)} />}
            <p className="min-w-0 wrap-break-word">
              <span className={mono ? VALUE : LABEL}>{node.text}</span>
              {node.note && <span className={`ml-3 ${QUIET}`}>{node.note}</span>}
            </p>
          </div>
          {node.children && node.children.length > 0 && <Branch nodes={node.children} mono={mono} nested />}
        </div>
      ))}
    </div>
  );
}
