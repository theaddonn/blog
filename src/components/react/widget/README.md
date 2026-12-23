# The figure kit

Every figure in a post is built from this folder, so they all look like one hand drew them. This page is for whoever adds a figure to a post, person or agent: which figure to use, how to use it, and how to build one the kit doesn't have.

- **See them all.** Run `pnpm dev` and open `/writing/figure-kit/`. That page is a draft post (`src/content/writing/figure-kit/`), so it is never published. It holds a working example of every figure: copy from it.
- **Props.** Each component's file says at the top what it is for and documents every prop. Read the file.
- **Site-wide rules** (type scale, colours, tone): `DESIGN.md`.

## Whether to add a figure

A figure earns its place when a picture says it better than the paragraph would: a layout, an order of events, a comparison of numbers. One idea per figure. A figure shows only what its post says: the real bytes, numbers and names from the work.

## Which figure

Import all of these from `@/components/react/widget`.

| To show | Use |
| --- | --- |
| **Bytes and memory** | |
| The bytes of a format or a packet, field by field | `ByteLayout` |
| The bits of one byte or register | `BitField` |
| A structure's fields as rows: offset, type, size, a note | `FieldTable`, beside a `ByteLayout` or alone when it is too long to draw |
| Raw bytes as they sit in the file, with ranges marked | `HexDump` |
| Regions stacked top to bottom: an address space, a stack frame, a file's sections | `MemoryMap` |
| A few bytes before and after a patch or a hook | `BytePatch` |
| A machine's state at one moment: registers at a crash, a struct at a breakpoint | `Registers` |
| One calculation with its terms named: an address, an offset, a packed value | `Calc` |
| A few objects and the pointers between them: a vtable, a free list, a dangling pointer | `Pointers` |
| **Code and programs** | |
| Disassembly, bytecode or a log with notes on some lines | `Listing` (code with nothing to point at stays a fenced code block) |
| A change to code | `Diff` |
| The same thing in two forms, matched group by group: source and its assembly, assembly and its decompilation | `SideBySide` |
| A command and what it printed | `Terminal` |
| A string cut into named pieces: a URL, a payload, a line's tokens, a command line | `Tokens` |
| A stack machine or an interpreter, step by step | `Trace` |
| A small function's blocks and the jumps between them | `Blocks` |
| **Order and structure** | |
| Steps in order, each with where it happens | `Flow` |
| Messages between two to four parties: a handshake, a request and its reply | `Sequence` |
| The steps of two or three threads in the order they ran: a race, a check and a later use | `Interleaving` |
| Dated events | `Timeline` |
| Things that last, on one axis: an object's lifetime, what each thread is doing, the versions a bug affects | `Spans` |
| A hierarchy: a syntax tree, a folder, a call tree | `Tree` |
| The parts of a system and what sits on what (the block diagram) | `Layers` |
| States and what moves between them | `States` |
| Which things support which: yes, partly, no | `Matrix` |
| **Protocols and hardware** | |
| A packet's layers, outermost first | `Envelope` |
| Signals over time: a bus transfer, a handshake on wires | `Timing` |
| The pins of one chip or header | `Pinout` |
| Which pin goes to which between two boards | `Wiring` |
| **Numbers** | |
| A few measurements of things with no order between them | `BarChart` |
| One to three measurements across something ordered (versions, builds, sizes), up to two moments marked | `LineChart` |
| A distribution in buckets | `Columns` |
| One whole and the share of each part | `Split` |
| Many small things of a few kinds, in rows: pages, opcodes, slots | `Grid` |
| Rows of values to be read exactly | `Table` (the post's own table, in a frame) |
| The fixed facts a write-up opens with: an advisory, a target, a build | `Facts` |
| A build's parts, how many of each, what they cost and the total | `PartsList` |
| Two or three headline numbers under a figure | `Readouts` |
| **Pictures and video** | |
| A screenshot or photo with parts pointed at | `Annotated` |
| Two pictures side by side: before and after, expected and actual | `Pair` |
| The same, when the difference is too small to see side by side | `BeforeAfter` (interactive) |
| A few pictures in order | `Frames` |
| A short recording | `Clip` |
| **In the text** | |
| An aside: a caveat, a warning before a risky step, an update | `Note` from `@/components/Note.astro`, at most twice in a post |

## Using one

```mdx
import { ByteLayout, Widget, WidgetBody } from '@/components/react/widget';

<Widget title="The record header" subtitle="Little endian. Outlined bytes change from file to file.">
  <WidgetBody>
    <ByteLayout
      label="The first eight bytes of a record"
      fields={[
        { offset: 0, name: 'magic · u32', bytes: ['7f', '52', '45', '43'] },
        { offset: 4, name: 'version · u16', bytes: ['02', '00'] },
        { offset: 6, name: 'flags · u16', unknown: 2 },
      ]}
    />
  </WidgetBody>
</Widget>
```

- **The frame.** Every figure sits in a `Widget`. `title`: what it is, a few words, no full stop. `subtitle`: one line on what you are looking at (the source, the unit, a convention). `caption`: one or two sentences on what to notice, and only when there is something the picture doesn't say by itself.
- **`label`.** What the diagram shows, in words. It is read out by screen readers.
- **Static by default.** A figure is plain HTML made at build time. An interactive one (`BeforeAfter`, or anything using `Segmented`, `RangeSlider`, `Toggle` or `TextField`) takes `client:visible` on its tag in the MDX.
- **Words and data.** Names in words are set in sans; data (offsets, bytes, values, identifiers) in mono. Where a text may be either, the component decides from the text itself, so write an identifier the way the code has it (`buf[32]`, `ws2_32.dll`). The name under a bracket (a field of a `ByteLayout` or `BitField`, a term of a `Calc`) is a label and always sans; its type goes after ` · ` or in `type` and is mono.
- **Colour.** A figure with one kind of thing uses the first colour. More colours tell kinds apart, in the order the data gives them, so two figures of the same structure (a `ByteLayout` and its `FieldTable`) match when their fields are in the same order.
- **Phones.** Give a figure data that fits a phone: up to 16 columns in a `Grid`, 16 ticks in a `Timing`, five columns in a `Matrix`. Past that it scrolls inside its frame, with a line on the cut edge.

## Building one the kit doesn't have

A post sometimes needs a picture no kit figure draws, as the bone batcher and the form anatomy were. First make sure a kit figure with different data, or two kit figures one after the other, doesn't already say it.

A post's own figure lives in `src/components/react/posts/<post id>/`. When a second post needs it, move it into this folder, export it from `index.tsx`, add an example to the gallery and a row to the table above.

1. Read `parts.tsx` whole, then the two kit components closest to what you are drawing.
2. Draw it from the parts: `Cell` and `Cells`, `Bar`, `Bracket`, `Arrow`, `Swatch`, `Legend` and `LegendKey`, the text styles `LABEL`, `NAME`, `QUIET`, `DATA` and `VALUE`, `series(n)` for colour and `face(text)` for mono or sans. When a part is missing something, add it to the part.
3. Give it one typed data prop and a `label`, each documented in a line, and a comment at the top saying what it is for. Data in, picture out.
4. Put it in a `Widget` in the post.
5. Check it (below).

### House rules

- **The cell is the unit.** 28px square, 32px from 640px up. Cells sit 3px apart, groups 20px apart, a legend 16px above its diagram. Heights and offsets are multiples of the cell.
- **Four looks.** `filled`: solid colour, the thing the figure is about. `outline`: a value that isn't fixed. `open`: a hairline box around something real the figure isn't about. `empty`: the same box with grey text, for nothing, or nothing new.
- **Colour.** `series(n)` and the theme's neutrals (`ink`, `body`, `mute`, `line`, `line-strong`, `sunken`, `paper`). A series colour fills an area, edges an outline, or draws a chart's line or a wire. Text on a series colour gets its colour from `Cell`, `Bar` or `inkOn()`, because some of the colours are light. All other text and every other line is ink or grey, always by those names: for a reader with their own colours (`forced-colors`) the names turn into theirs, and a grey written out would not.
- **Lines.** 1px: `line-strong` for connectors and axes, `line` for gridlines and rules. Arrows are `Arrow`; a dashed one is a reply or a return. Data drawn as a line (a chart's line, a signal's trace) is 1.5px.
- **Corners.** Square. Only the frame, the controls and the free end of a chart's bar (3px) are rounded.
- **Type.** From the scale: `text-2xs` for mono data, `text-xs` for labels, `text-sm` for a sentence. Weight 400, or 500 for a cell or a name.
- **Markup.** Lay grids out with CSS grid and give them table or list roles: the post's text styles reach `<table>`, `<ul>` and `<ol>` inside a figure (a `<dl>` is left alone). An `<img>` in a figure takes `rounded-none!`.
- **Width.** A diagram that is wide by nature wraps between its groups or turns into a vertical form on a phone. If it has to scroll, its scrolling element has the classes `scrolls overflow-x-auto`.
- **Impossible data.** `throw` from the component, so the build fails instead of drawing something wrong.
- **Tailwind.** Class names are written out in full; a colour that varies goes in `style`. A class used for the first time that has no effect in dev: `touch src/styles/global.css`.

### Done when

- `node_modules/.bin/tsc --noEmit -p .` passes. It checks components, not MDX: for a figure written in a post, load the page and read every label against your data, since a misspelt prop draws nothing and says nothing.
- You have looked at it at 1536px and at 390px wide, in the light and the dark theme: nothing is cut off, the page doesn't scroll sideways at 390px, and every label on a colour is readable.
- Next to the bone batcher and the draw call chart (`/writing/block-as-entities/`) it looks drawn by the same hand.
- If you changed a shared part, every figure in the posts and the gallery looks as it did before, apart from what you meant to change.
- A static figure uses no hooks, nothing depends on hover, and anything tappable is at least 40px tall on a touch screen.
