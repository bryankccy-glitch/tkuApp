import type { PlaceCategory } from '@/data/places';

/**
 * One colour per building category, shared by the 2D pins, the 3D labels and the legend.
 * Each is dark enough for white bold text (≥ 4.5:1) on both light and dark maps.
 */
export const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  academic: '#2558C9',
  library: '#6A3FC4',
  admin: '#9A5B00',
  culture: '#B83279',
  sports: '#167A4C',
  service: '#0B7380',
  gate: '#4B5563',
  other: '#4B5563',
};

/** Escapes text for the small HTML strings Leaflet's divIcon takes. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export interface PinBox { x: number; y: number; w: number; h: number; fixed?: boolean }

/**
 * Offsets that pull overlapping pin tags apart (screen pixels), so no code hides behind another.
 * Each overlapping pair is pushed apart along the axis that needs the smaller move; a `fixed`
 * pin (the selected one) stays put and the other moves the whole way. Pins that do not overlap
 * get {0, 0}, so a zoomed-in map shows every tag exactly on its building.
 */
export function spreadPins(boxes: PinBox[], gap = 2, rounds = 10): { dx: number; dy: number }[] {
  const pos = boxes.map((b) => ({ x: b.x, y: b.y }));
  for (let r = 0; r < rounds; r += 1) {
    let moved = false;
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i]!, b = boxes[j]!;
        if (a.fixed && b.fixed) continue;
        const pa = pos[i]!, pb = pos[j]!;
        const ox = (a.w + b.w) / 2 + gap - Math.abs(pb.x - pa.x);
        const oy = (a.h + b.h) / 2 + gap - Math.abs(pb.y - pa.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const vertical = oy <= ox;
        const dir = Math.sign(vertical ? pb.y - pa.y : pb.x - pa.x) || 1;
        const need = vertical ? oy : ox;
        const shareA = a.fixed ? 0 : b.fixed ? 1 : 0.5;
        if (vertical) { pa.y -= dir * need * shareA; pb.y += dir * need * (1 - shareA); }
        else { pa.x -= dir * need * shareA; pb.x += dir * need * (1 - shareA); }
      }
    }
    if (!moved) break;
  }
  return pos.map((p, i) => ({ dx: Math.round(p.x - boxes[i]!.x), dy: Math.round(p.y - boxes[i]!.y) }));
}

/** Pin markup for the 2D map: a rounded tag with the building code, coloured by category. */
export function pinHtml(code: string, category: PlaceCategory, active: boolean): string {
  return `<span class="map-pin${active ? ' map-pin--active' : ''}" style="--pin:${CATEGORY_COLORS[category]}">${escapeHtml(code)}</span>`;
}
