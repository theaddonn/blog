import type { CSSProperties, ReactNode } from 'react';
import { SERIES_COLORS, Widget, WidgetBody } from '@/components/react/widget';

/*
 * The form from the post's script example, with each part outlined in the colour of the component
 * that styles it. A sketch, not a screenshot: only which part belongs to which component is real.
 */

const [PANEL, LABEL, TEXTFIELD] = SERIES_COLORS;

const PARTS = [
  { name: 'minecraft:form_panel', color: PANEL },
  { name: 'minecraft:form_label', color: LABEL },
  { name: 'minecraft:form_textfield', color: TEXTFIELD },
] as const;

const outline = (color: string): CSSProperties => ({ boxShadow: `inset 0 0 0 2px ${color}` });

export default function FormAnatomy() {
  return (
    <Widget
      title="What a style reaches"
      subtitle="The form from the script example below."
      caption="Control labels like Name stay white. Buttons, toggles, sliders, dropdowns and dividers ignore their styleId."
    >
      <WidgetBody>
        <Legend />
        <div className="mt-5 max-w-sm space-y-3 p-4" style={outline(PANEL!)}>
          <div className="p-3" style={outline(LABEL!)}>
            <p className="text-sm font-medium text-ink">Guild Registration</p>
            <p className="mt-0.5 text-sm text-body">Please complete your registration.</p>
          </div>
          <div className="bg-sunken p-3" style={outline(TEXTFIELD!)}>
            <p className="text-xs text-mute">Name</p>
            <p className="mt-1.5 px-2.5 py-1.5 text-sm text-ink" style={outline(TEXTFIELD!)}>
              Steve
            </p>
          </div>
          <div className="flex gap-2">
            <Ignored>button</Ignored>
            <Ignored>toggle</Ignored>
          </div>
        </div>
      </WidgetBody>
    </Widget>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-2xs text-body">
      {PARTS.map((part) => (
        <li key={part.name} className="flex items-center gap-2">
          <span className="size-2.5" style={{ background: part.color }} />
          {part.name}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="size-2.5 border border-dashed border-line-strong" />
        ignored
      </li>
    </ul>
  );
}

function Ignored({ children }: { children: ReactNode }) {
  return <span className="border border-dashed border-line-strong px-3 py-1.5 text-xs text-mute">{children}</span>;
}
