import type { CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import type { StackLayer } from '../Stack';
import { showArea } from '@/lib/events';

interface Props {
  layers: StackLayer[];
  open: number;
  /** The pointer went over an area. */
  onPoint: (index: number) => void;
  /** An area was clicked, tapped or tabbed to. */
  onChoose: (index: number) => void;
}

/** The areas beside the drawing, as an accordion: the open one shows its links. */
export function StackList({ layers, open, onPoint, onChoose }: Props) {
  return (
    <ul className="stack-list" style={{ '--rows': Math.ceil(layers.length / 2) } as CSSProperties}>
      {layers.map((layer, index) => (
        <StackRow
          key={layer.id}
          layer={layer}
          isOpen={index === open}
          onPoint={() => onPoint(index)}
          onChoose={() => onChoose(index)}
        />
      ))}
    </ul>
  );
}

interface RowProps {
  layer: StackLayer;
  isOpen: boolean;
  onPoint: () => void;
  onChoose: () => void;
}

function StackRow({ layer, isOpen, onPoint, onChoose }: RowProps) {
  return (
    <li data-domain={layer.id} data-open={isOpen} className="stack-row" onMouseEnter={onPoint}>
      <button type="button" aria-expanded={isOpen} onFocus={onChoose} onClick={onChoose} className="stack-name">
        <span className="swatch" />
        {layer.name}
      </button>
      {/* Closed rows stay in the page so they can unfold smoothly; inert keeps
          their links out of the tab order until then. The inner div is what
          the unfold clips. */}
      <div className="stack-detail" inert={!isOpen}>
        <div>
          <p className="flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5 pb-1 pl-[1.1rem] text-xs leading-snug">
            {layer.items.map((item) => (
              <a key={item.href} href={item.href} target="_blank" rel="noopener" className="stack-link">
                {item.label}
                <ArrowUpRight size={11} />
              </a>
            ))}
            {/* Always on a line of its own, so it never reads as one more project. */}
            <span className="basis-full">
              <button type="button" onClick={() => showArea(layer.id)} className="stack-link">
                show below
                <ArrowDown size={11} />
              </button>
            </span>
          </p>
        </div>
      </div>
    </li>
  );
}
