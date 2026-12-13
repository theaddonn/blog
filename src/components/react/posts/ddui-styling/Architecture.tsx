import { Flow, Widget, WidgetBody, type FlowStep } from '@/components/react/widget';

// The text diagram from the post's Architecture section, plus where the class ends up.
const STEPS: FlowStep[] = [
  { label: 'resource pack', names: ['RP/ddui/styling/*.json'] },
  { label: 'compiled at load time', names: ['pack://styling/data-driven-style.css', '.ddui-style-id-<namespace>_<name>', '{ --panelPadding…; --typographyColor…; … }'] },
  { label: 'on the element', names: ['class="ddui-style-id-<namespace>_<name>"'] },
];

export default function Architecture() {
  return (
    <Widget title="From a style file to a styled form">
      <WidgetBody>
        <Flow label="DDUI styling architecture" steps={STEPS} />
      </WidgetBody>
    </Widget>
  );
}
