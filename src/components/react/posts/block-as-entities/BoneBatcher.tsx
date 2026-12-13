import { useState } from 'react';
import { inkOn, RangeSlider, Readout, Readouts, SERIES_COLORS, Toggle, Widget, WidgetBody } from '@/components/react/widget';

/** Bones per draw call. */
const BATCH_SIZE = 8;
// One colour per draw call, in order.
const BATCH_COLORS = SERIES_COLORS.slice(0, 3);
/** As many bones as there are colours for. */
const MAX_BONES = BATCH_SIZE * BATCH_COLORS.length;

const VILLAGER_BONES = ['body', 'head', 'arms', 'leg0', 'leg1', 'held_item', 'helmet', 'hat', 'nose'];

// "Hiding" bones changes nothing about how many are processed, only which get drawn.
const isHidden = (bone: number, hideEveryOther: boolean) => hideEveryOther && bone % 2 === 1;

export default function BoneBatcher() {
  const [boneCount, setBoneCount] = useState(VILLAGER_BONES.length);
  const [hideEveryOther, setHideEveryOther] = useState(false);

  const drawCalls = Math.ceil(boneCount / BATCH_SIZE);
  const isVillager = boneCount === VILLAGER_BONES.length;
  const bonesShown = hideEveryOther ? Math.ceil(boneCount / 2) : boneCount;

  return (
    <Widget
      title="Try it: bones into draw calls"
      subtitle="Every 8 bones close a batch. The 9th opens a new draw call."
      caption={caption(hideEveryOther, isVillager)}
    >
      <WidgetBody>
        <div className="flex min-h-17 flex-wrap items-start gap-5">
          {Array.from({ length: drawCalls }, (_, batch) => (
            <Batch key={batch} batch={batch} boneCount={boneCount} hideEveryOther={hideEveryOther} isVillager={isVillager} />
          ))}
        </div>

        <div className="mt-6 grid items-center gap-x-8 gap-y-4 sm:grid-cols-[1fr_auto]">
          <RangeSlider label="Bones" value={boneCount} min={1} max={MAX_BONES} onChange={setBoneCount} />
          <Toggle checked={hideEveryOther} onChange={setHideEveryOther}>
            Hide every other bone with <code className="font-mono text-2xs text-ink">part_visibility</code>
          </Toggle>
        </div>
      </WidgetBody>

      <Readouts>
        <Readout label="Draw calls" value={drawCalls} />
        <Readout label="Bones on screen" value={bonesShown} />
        <Readout label="Bones through the vertex shader" value={boneCount} />
      </Readouts>
    </Widget>
  );
}

function caption(hideEveryOther: boolean, isVillager: boolean): string {
  if (hideEveryOther) {
    return 'Hidden bones still fill their slot in the batch and still run the vertex shader. Only the rasteriser skips them.';
  }
  if (isVillager) {
    return 'Nine bones is the vanilla villager. Eight fit in the first draw call and the nose gets one of its own.';
  }
  return 'Set it to 9 to get the vanilla villager, or flip the switch to see what part_visibility actually saves.';
}

interface BatchProps {
  batch: number;
  boneCount: number;
  hideEveryOther: boolean;
  isVillager: boolean;
}

/** The bones in one draw call, with the call's label underneath. */
function Batch({ batch, boneCount, hideEveryOther, isVillager }: BatchProps) {
  const first = batch * BATCH_SIZE;
  const bones = Array.from({ length: Math.min(BATCH_SIZE, boneCount - first) }, (_, k) => first + k);
  const color = BATCH_COLORS[batch]!;
  // The villager's ninth bone is the only one in its second draw call.
  const note = isVillager && batch === 1 ? ' · the nose' : '';

  return (
    <div>
      <div className="flex gap-0.75">
        {bones.map((bone) => (
          <Bone
            key={bone}
            number={bone + 1}
            name={isVillager ? VILLAGER_BONES[bone]! : `bone ${bone + 1}`}
            color={color}
            hidden={isHidden(bone, hideEveryOther)}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 text-body">
        <span className="h-px grow bg-line-strong" />
        <span className="font-mono text-2xs whitespace-nowrap">
          draw call {batch + 1}
          {note}
        </span>
        <span className="h-px grow bg-line-strong" />
      </div>
    </div>
  );
}

/** A filled square, or just its outline when hidden. */
function Bone({ number, name, color, hidden }: { number: number; name: string; color: string; hidden: boolean }) {
  return (
    <span
      title={name}
      className="grid size-7 place-items-center font-mono text-2xs font-medium transition-all duration-200 sm:size-8"
      style={
        hidden
          ? { background: 'transparent', boxShadow: `inset 0 0 0 2px ${color}`, color: 'var(--mute)' }
          : { background: color, color: inkOn(color) }
      }
    >
      {number}
    </span>
  );
}
