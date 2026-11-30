import { describe, expect, it } from 'vitest';
import { spreadPins, type PinBox } from '../mapStyle';

const overlaps = (a: PinBox, b: PinBox) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
const moved = (boxes: PinBox[]) => spreadPins(boxes).map((o, i) => ({ ...boxes[i]!, x: boxes[i]!.x + o.dx, y: boxes[i]!.y + o.dy }));

describe('spreadPins', () => {
  it('leaves separate tags exactly on their buildings', () => {
    expect(spreadPins([{ x: 0, y: 0, w: 26, h: 22 }, { x: 100, y: 0, w: 26, h: 22 }])).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }]);
  });
  it('pulls overlapping tags apart (K over G, FL over Z)', () => {
    const out = moved([{ x: 290, y: 300, w: 26, h: 22 }, { x: 292, y: 314, w: 26, h: 22 }, { x: 320, y: 372, w: 30, h: 22 }, { x: 323, y: 395, w: 26, h: 22 }]);
    for (let i = 0; i < out.length; i += 1) for (let j = i + 1; j < out.length; j += 1) expect(overlaps(out[i]!, out[j]!)).toBe(false);
  });
  it('keeps the selected tag in place and moves the other', () => {
    const [a, b] = spreadPins([{ x: 0, y: 0, w: 36, h: 30, fixed: true }, { x: 4, y: 6, w: 26, h: 22 }]);
    expect(a).toEqual({ dx: 0, dy: 0 });
    expect(b!.dy).toBeGreaterThan(0);
  });
  it('separates tags stacked on the same point', () => {
    const out = moved([{ x: 50, y: 50, w: 26, h: 22 }, { x: 50, y: 50, w: 26, h: 22 }, { x: 50, y: 50, w: 26, h: 22 }]);
    expect(overlaps(out[0]!, out[1]!) || overlaps(out[1]!, out[2]!) || overlaps(out[0]!, out[2]!)).toBe(false);
  });
});
