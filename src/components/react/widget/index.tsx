import type { ReactNode } from 'react';
import { Slider, Switch } from 'radix-ui';

/*
 * The pieces every figure in a post is built from, so they all look like one family:
 * a frame with a title and a caption, a padded body, number tiles, a segmented toggle,
 * a labelled slider and a labelled switch, plus two static diagrams (a byte layout and a flow).
 * Sizes follow the type scale in DESIGN.md.
 */

export { inkOn, SERIES_COLORS } from './colors';
export { ByteLayout, type ByteField } from './ByteLayout';
export { Flow, type FlowStep } from './Flow';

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

/** A small set of mutually exclusive buttons, such as chart / table. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="flex rounded-[var(--radius-key)] bg-sunken p-0.5 text-xs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className="h-7 cursor-pointer rounded-[calc(var(--radius-key)-1px)] px-2.5 text-mute pointer-coarse:h-10 pointer-coarse:px-3.5 transition-colors aria-pressed:bg-paper aria-pressed:text-ink aria-pressed:shadow-[0_1px_0_0_var(--line-strong)]"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** How the current value is written next to the label. */
  format?: (value: number) => ReactNode;
}

export function RangeSlider({ label, value, min, max, step = 1, onChange, format = String }: RangeProps) {
  return (
    <label className="flex items-center gap-4">
      <span className="flex-none text-sm text-body">
        {label} <b className="ml-1 font-mono text-2xs font-medium text-ink tabular-nums">{format(value)}</b>
      </span>
      <Slider.Root
        className="relative flex h-8 min-w-24 grow touch-none items-center"
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([next]) => onChange(next ?? min)}
        aria-label={label}
      >
        <Slider.Track className="relative h-1.5 grow rounded-full bg-line-strong">
          <Slider.Range className="absolute h-full rounded-full bg-ink" />
        </Slider.Track>
        {/* A round handle like the switch's, small to look at, with a finger-sized area around it to grab. */}
        <Slider.Thumb
          aria-label={label}
          className="relative block size-4.5 cursor-grab rounded-full border-2 border-paper bg-ink shadow-[0_0_0_1px_var(--ink)] after:absolute after:-inset-3 after:content-[''] active:cursor-grabbing"
        />
      </Slider.Root>
    </label>
  );
}

export function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-body">
      <Switch.Root
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-6 w-10 flex-none cursor-pointer rounded-full bg-line-strong transition-colors after:absolute after:-inset-2 after:content-[''] data-[state=checked]:bg-ink"
      >
        {/* On the dark page a page-coloured knob on a dark track looks like a hole; off, it is light there. */}
        <Switch.Thumb className="block size-4.5 translate-x-0.75 rounded-full bg-paper transition-transform data-[state=checked]:translate-x-4.75 dark:data-[state=unchecked]:bg-body" />
      </Switch.Root>
      {/* One span, so inline code wraps with the words instead of becoming its own flex item. */}
      <span>{children}</span>
    </label>
  );
}
