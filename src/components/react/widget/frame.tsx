import type { ReactNode } from 'react';

/*
 * The frame every figure in a post sits in: a title, an optional line under it, optional controls,
 * the body, and an optional caption. Plus the padded body itself and the row of number tiles.
 */

interface WidgetProps {
  title: string;
  /** One short line under the title: what you're looking at. */
  subtitle?: string;
  /** Controls in the top right, such as a `Segmented` view switch. */
  actions?: ReactNode;
  /** One or two sentences under the figure: what to notice. */
  caption?: ReactNode;
  children: ReactNode;
}

export function Widget({ title, subtitle, actions, caption, children }: WidgetProps) {
  return (
    <figure className="widget">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <p className="text-base font-medium text-ink">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-mute">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
      {caption && <figcaption className="border-t border-line px-5 py-3.5 text-left! sm:px-6">{caption}</figcaption>}
    </figure>
  );
}

/** The padded area of a widget. Stack several with `divided` to put hairlines between them. */
export function WidgetBody({ children, divided = false }: { children: ReactNode; divided?: boolean }) {
  return <div className={`px-5 py-5 sm:px-6 ${divided ? 'border-t border-line' : ''}`}>{children}</div>;
}

/** A row of number tiles along the bottom of a widget. */
export function Readouts({ children }: { children: ReactNode }) {
  return <div className="grid auto-cols-fr grid-flow-col gap-px border-t border-line bg-line text-center">{children}</div>;
}

export function Readout({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="bg-paper px-3 py-3.5">
      <p className="text-2xl leading-none font-medium tracking-tight text-ink tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs leading-tight text-mute">{label}</p>
    </div>
  );
}
