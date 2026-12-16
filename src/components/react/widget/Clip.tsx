import type { Picture } from './Annotated';

/*
 * A short screen recording or a video of a build: the thing moving, where a still can't show it.
 * The browser's own controls; it never plays by itself and loads nothing until asked. The poster
 * sets the box's shape, so nothing moves when the video arrives. No JS.
 */

interface ClipProps {
  /** What the video shows, in words, for screen readers. */
  label: string;
  /** The imported video file's URL. */
  src: string;
  /** An image import shown until it plays; it also sets the box's shape. */
  poster: Picture;
  /** Start again at the end. */
  loop?: boolean;
}

export function Clip({ label, src, poster, loop = false }: ClipProps) {
  return (
    // Square, with the figure's hairline, like a picture in a figure.
    <video
      src={src}
      poster={poster.src}
      width={poster.width}
      height={poster.height}
      controls
      playsInline
      muted
      loop={loop}
      preload="none"
      aria-label={label}
      className="block h-auto w-full border border-line bg-sunken object-cover"
      style={{ aspectRatio: `${poster.width} / ${poster.height}` }}
    />
  );
}
