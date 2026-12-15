import type { ReactNode } from 'react';
import { Slider, Switch } from 'radix-ui';

/*
 * The controls of an interactive figure: a segmented switch between views, a labelled slider and
 * a labelled on/off switch. (`TextField`, the typed input, is in its own file.) A figure that uses
 * one keeps state, so its post mounts it with `client:visible`.
 */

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
