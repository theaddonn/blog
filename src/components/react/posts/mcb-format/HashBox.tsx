import { useState } from 'react';
import { ByteLayout, Widget, WidgetBody } from '@/components/react/widget';
import { fnv1a32, hex32, littleEndianBytes } from './fnv1a';
import TextField from './TextField';

// Appendix B's first entry, so the figure opens on a value the reader can check.
const EXAMPLE_KEY = 'minecraft:camera';

export default function HashBox() {
  const [key, setKey] = useState(EXAMPLE_KEY);
  const hash = fnv1a32(key);

  return (
    <Widget title="Try it: FNV-1a" subtitle="Type a component key, namespace included.">
      <WidgetBody>
        <TextField label="Key" value={key} onChange={setKey} />
        <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
          <div>
            <p className="text-xs text-mute">Hash</p>
            <p className="mt-1 font-mono text-xl text-ink tabular-nums">{hex32(hash)}</p>
          </div>
          <ByteLayout label="Stored bytes" fields={[{ name: 'stored, little endian', bytes: littleEndianBytes(hash) }]} />
        </div>
      </WidgetBody>
    </Widget>
  );
}
