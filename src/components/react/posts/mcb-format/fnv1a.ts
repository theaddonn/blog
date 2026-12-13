/** 32-bit FNV-1a, as in the post's Python. */
const OFFSET_BASIS = 0x811c9dc5;
const PRIME = 0x01000193;

const encoder = new TextEncoder();

export function fnv1a32(text: string): number {
  let hash = OFFSET_BASIS;
  for (const byte of encoder.encode(text)) {
    // Math.imul keeps the low 32 bits, which is the post's `& 0xffffffff`.
    hash = Math.imul(hash ^ byte, PRIME) >>> 0;
  }
  return hash;
}

/** The four bytes as they sit in the file: least significant first. */
export function littleEndianBytes(value: number): string[] {
  return [0, 8, 16, 24].map((shift) => ((value >>> shift) & 0xff).toString(16).padStart(2, '0'));
}

export const hex32 = (value: number) => `0x${value.toString(16).padStart(8, '0')}`;
