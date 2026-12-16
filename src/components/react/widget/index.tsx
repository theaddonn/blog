/*
 * The figure kit: everything a figure in a post is built from, so they all look like one family.
 * README.md in this folder says which diagram is for what, and how to build a new one.
 * Sizes follow the type scale in DESIGN.md.
 */

// The frame and the controls.
export { Readout, Readouts, Widget, WidgetBody } from './frame';
export { RangeSlider, Segmented, Toggle } from './controls';
export { TextField } from './TextField';

// The parts diagrams are drawn with.
export { inkOn, SERIES_COLORS } from './colors';
export { Arrow, Bar, Bracket, Cell, Cells, CELL_GAP, CELL_HEIGHT, CELL_SIZE, DATA, face, inGroups, isCode, LABEL, Legend, LegendKey, NAME, QUIET, series, Swatch, VALUE } from './parts';

// Bytes and memory.
export { BitField, type BitFieldPart } from './BitField';
export { ByteLayout, type ByteField } from './ByteLayout';
export { BytePatch } from './BytePatch';
export { FieldTable, type StructField } from './FieldTable';
export { HexDump, type HexMark } from './HexDump';
export { MemoryMap, type MemoryRegion } from './MemoryMap';
export { Registers, type Register } from './Registers';
export { Calc, type CalcPart, type CalcTerm } from './Calc';
export { Pointers, type PointerField, type PointerObject } from './Pointers';

// Code and programs as they run.
export { Listing, type ListingLine } from './Listing';
export { Diff, type DiffLine } from './Diff';
export { SideBySide, type MatchedGroup } from './SideBySide';
export { Terminal, type TerminalLine } from './Terminal';
export { Tokens, type TokenPart, type TokenPiece } from './Tokens';
export { Trace, type TraceStep } from './Trace';
export { Blocks, type Block, type Jump } from './Blocks';

// Order and structure.
export { Flow, type FlowStep } from './Flow';
export { Sequence, type SequenceMessage } from './Sequence';
export { Interleaving, type InterleavedStep } from './Interleaving';
export { Timeline, type TimelineEvent } from './Timeline';
export { Spans, type Span, type SpanRow } from './Spans';
export { Tree, type TreeNode } from './Tree';
export { Layers, type Layer, type LayerPart } from './Layers';
export { States, type State, type StateMove } from './States';
export { Matrix, type MatrixRow } from './Matrix';

// Protocols and hardware.
export { Envelope, type EnvelopeLayer } from './Envelope';
export { Timing, type TimingSignal } from './Timing';
export { Pinout, type Pin } from './Pinout';
export { Wiring, type Wire } from './Wiring';

// Numbers.
export { BarChart, type BarRow } from './BarChart';
export { Columns, type Bin } from './Columns';
export { LineChart, type Line } from './LineChart';
export { Split, type SplitPart } from './Split';
export { Grid, type GridKind } from './Grid';
export { Table, type TableColumn } from './Table';
export { Facts, type Fact } from './Facts';
export { PartsList, type BuildPart } from './PartsList';

// Pictures and video.
export { Annotated, type Mark, type Picture } from './Annotated';
export { Pair } from './Pair';
export { BeforeAfter } from './BeforeAfter';
export { Frames, type Frame } from './Frames';
export { Clip } from './Clip';
