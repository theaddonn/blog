import { ByteLayout, Widget, WidgetBody, type ByteField } from '@/components/react/widget';

/*
 * The fixed layouts from the post, drawn byte by byte. Every byte here is copied from the post's
 * own tables and hex dumps; outlines are bytes whose value depends on the file.
 */

// 0x267052A0B125277D, stored little endian.
const ARCHIVE_HEADER: ByteField[] = [
  { offset: 0, name: 'magic · u64', bytes: ['7d', '27', '25', 'b1', 'a0', '52', '70', '26'] },
  { offset: 8, name: 'entry_count · u32', unknown: 4 },
  { offset: 12, name: 'version · u32', bytes: ['01', '00', '00', '00'] },
  { offset: 16, name: 'descriptors', span: '256 × entry_count' },
];

const ENTRY_DESCRIPTOR: ByteField[] = [
  { offset: 0, name: 'name length · 0 to 247', unknown: 1 },
  { offset: 1, name: 'name', span: 'UTF-8, zero padded, up to 247' },
  { offset: 248, name: 'content_offset · u32', unknown: 4 },
  { offset: 252, name: 'content_len · u32', unknown: 4 },
];

// The voxel shape file, format_version 1.21.110.
const MCB_HEADER: ByteField[] = [
  { offset: 0, name: 'magic', bytes: ['7f', '4d', '43', '42'] },
  { offset: 4, name: 'major · u16', bytes: ['01', '00'] },
  { offset: 6, name: 'minor · u16', bytes: ['15', '00'] },
  { offset: 8, name: 'patch · u32', bytes: ['6e', '00', '00', '00'] },
  { offset: 12, name: 'root type', bytes: ['15'], span: 'minecraft:voxel_shape' },
];

const ZERO_F32S = Array<string>(12).fill('00');

const VOXEL_SHAPE_BODY: ByteField[] = [
  { offset: 12, name: 'root type', bytes: ['15'], span: 'minecraft:voxel_shape' },
  { offset: 34, name: 'description.identifier', bytes: ['16'], span: 'minecraft:box_16x10x16' },
  { offset: 57, name: 'boxes', bytes: ['01'] },
  { offset: 58, name: 'min [0, 0, 0]', bytes: ZERO_F32S },
  { offset: 70, name: 'max [16, 10, 16]', bytes: ['00', '00', '80', '41', '00', '00', '20', '41', '00', '00', '80', '41'] },
];

export function ContainerLayout() {
  return (
    <Widget title="The .brarchive container" subtitle="Little endian. Outlined bytes change from file to file.">
      <WidgetBody>
        <ByteLayout label="Archive header" fields={ARCHIVE_HEADER} />
      </WidgetBody>
      <WidgetBody divided>
        <p className="mb-4 text-xs text-mute">Each descriptor, 256 bytes</p>
        <ByteLayout label="Entry descriptor" fields={ENTRY_DESCRIPTOR} />
      </WidgetBody>
    </Widget>
  );
}

export function HeaderLayout() {
  return (
    <Widget title="The MCB header" subtitle="From the voxel shape file, format_version 1.21.110.">
      <WidgetBody>
        <ByteLayout label="MCB header" fields={MCB_HEADER} />
      </WidgetBody>
    </Widget>
  );
}

export function VoxelShapeLayout() {
  return (
    <Widget
      title="A closed object, byte by byte"
      subtitle="The voxel shape file from offset 12. Floats are f32."
      caption="No keys and no hashes. The schema alone says what each slot is."
    >
      <WidgetBody>
        <ByteLayout label="Voxel shape body" fields={VOXEL_SHAPE_BODY} />
      </WidgetBody>
    </Widget>
  );
}
