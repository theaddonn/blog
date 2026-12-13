import { Flow, Widget, WidgetBody, type FlowStep } from '@/components/react/widget';

// Straight from the post's Architecture section.
const ARCHITECTURE: FlowStep[] = [
  { label: 'resource pack', names: ['RP/atomic_client_entities/*.json'] },
  { label: 'at spawn time', names: ['AtomicClientEntityFactory'] },
  { label: 'client registry', names: ['ECS entity'] },
  {
    label: 'client systems',
    names: ['Initialization', 'MotionIntegration, TransformPrevSnapshot', 'AnimationContext', 'render pipeline → UniversalEntityRendererBatchBuilder'],
  },
];

// From the Distribution and Multiplayer sections.
const MULTIPLAYER: FlowStep[] = [
  { label: 'player’s skin', names: ['SerializedPersonaPieceHandle'], note: 'A piece of type persona_coco and its pack UUID. No definition, geometry or textures.' },
  { label: 'server', note: 'Relays the skin.' },
  { label: 'each viewer’s client', note: 'Resolves the UUID through its own persona pipeline and spawns the ACE next to its owner.' },
];

export function Architecture() {
  return (
    <Widget title="From a pack file to a drawn entity" caption="Every step runs on the client.">
      <WidgetBody>
        <Flow label="Atomic client entity architecture" steps={ARCHITECTURE} />
      </WidgetBody>
    </Widget>
  );
}

export function Multiplayer() {
  return (
    <Widget title="How a companion reaches other players" caption="Only a reference crosses the network. The server never sees the companion.">
      <WidgetBody>
        <Flow label="Companion distribution" steps={MULTIPLAYER} />
      </WidgetBody>
    </Widget>
  );
}
