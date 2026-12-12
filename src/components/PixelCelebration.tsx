import type { CSSProperties } from 'react';

const COLORS = ['#F7CF68', '#B94A52', '#67D4DF', '#4EB88A', '#FFF0C9'];

/** Integer-sized, unfiltered rectangles. The flagpole celebration is one-shot. */
export default function PixelCelebration() {
  return <div className="pixel-celebration" aria-hidden="true">
    {Array.from({ length: 88 }, (_, i) => {
      const style = {
        '--x': (i * 37 + 11) % 101,
        '--delay': `${((i * 17) % 23) * 38}ms`,
        '--drift': `${18 + (i * 13) % 54}px`,
        '--duration': `${2.8 + ((i * 7) % 17) / 10}s`,
        '--color': COLORS[i % COLORS.length],
        '--w': `${4 + (i % 3) * 2}px`,
        '--h': `${4 + ((i + 1) % 3) * 2}px`,
      } as CSSProperties;
      return <i key={i} style={style}><b /></i>;
    })}
  </div>;
}
