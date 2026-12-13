import type { InputHTMLAttributes } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'className'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** A labelled one-line input for keys and values. The kit has none, so it lives here. Mono, since what goes in is data. */
export default function TextField({ label, value, onChange, ...rest }: TextFieldProps) {
  return (
    <label className="flex min-w-0 grow flex-col gap-1.5">
      <span className="text-xs text-mute">{label}</span>
      <input
        {...rest}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        autoComplete="off"
        className="h-9 w-full min-w-0 rounded-[var(--radius-key)] border border-line-strong bg-paper px-3 pointer-coarse:h-10 font-mono text-2xs text-ink outline-offset-2 focus-visible:border-ink"
      />
    </label>
  );
}
