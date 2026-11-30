"""Extract the six supplied card mockups; Pillow only, no generated artwork.

Detect straight card edges on the middle scanlines, inset past the glass rim,
then extend interior colors into the rounded corners (no transparent pixels).
Run from any directory: python3 scripts/make-app-icons.py
"""
from pathlib import Path
from statistics import median
from math import hypot
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
IDS = ('flame', 'obsidian', 'black', 'white', 'light-plain', 'light-italic')


def edge(im, axis, far, expected=None):
    """The strongest local transition in the outer third, away from the logo."""
    n = im.size[axis]
    lo, hi = (int(n * .68), int(n * .96)) if far else (int(n * .04), int(n * .32))
    if expected is not None:
        lo, hi = max(4, expected-45), min(n-4, expected+45)
    gray = im.convert('L').filter(ImageFilter.GaussianBlur(1))
    scores = {}
    for pos in range(lo, hi):
        samples = []
        for offset in (-12, -6, 0, 6, 12):
            mid = im.size[1-axis] // 2 + offset
            a, b = ((pos-3, mid), (pos+3, mid)) if axis == 0 else ((mid, pos-3), (mid, pos+3))
            samples.append(abs(gray.getpixel(a) - gray.getpixel(b)))
        scores[pos] = median(samples)
    return max(scores, key=scores.get)


def extract(im):
    left, right = edge(im, 0, False), edge(im, 0, True)
    expected = (im.height - (right-left)) // 2
    top = edge(im, 1, False, expected)
    bottom = edge(im, 1, True, im.height-expected)
    # Use a square inside all four edges, with 4% removed to exclude bevel/glow.
    side = min(right-left, bottom-top)
    inset = round(side * .04)
    size = side - 2*inset
    x0 = round((left+right-side)/2) + inset
    y0 = round((top+bottom-side)/2) + inset
    card = im.crop((x0, y0, x0+size, y0+size)).convert('RGB')
    # The inner arc is conservative: sample beyond the original rounded rim.
    radius = round(side * .27)
    soft = card.filter(ImageFilter.GaussianBlur(8))
    pixels = card.load()
    for y in range(size):
        for x in range(size):
            cx = min(max(x, radius), size-1-radius)
            cy = min(max(y, radius), size-1-radius)
            dx, dy = x-cx, y-cy
            distance = hypot(dx, dy)
            if distance > radius:
                sx = round(cx + dx * radius / distance)
                sy = round(cy + dy * radius / distance)
                pixels[x, y] = soft.getpixel((sx, sy))
    print('card', (left, top, right, bottom), 'interior', (x0, y0, size))
    return card


def save(im, path, size):
    im = im.resize((size, size), Image.Resampling.LANCZOS)
    # Adaptive palette retains antialiasing and gradients while keeping PNGs small.
    # Median filtering removes mockup grain while retaining sharp symbol edges.
    filtered = im.filter(ImageFilter.MedianFilter(11 if size >= 512 else 3))
    # Keep the original lettering/mark, especially the thin Campus OS subtitle.
    dark = sum(im.getpixel((size//2, 2))) < 384
    original, cleaned = im.load(), filtered.load()
    for y in range(size):
        for x in range(size):
            pixel = original[x, y]
            foreground = (max(pixel) > 95 or pixel[0]-min(pixel[1:]) > 30) if dark else min(pixel) < 180
            if foreground:
                cleaned[x, y] = pixel
    filtered.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)



def main():
    overview = Image.new('RGB', (600, 440), '#dedede')
    for i, name in enumerate(IDS):
        print(name, end=': ')
        card = extract(Image.open(ROOT / f'design/app-icons-src/{name}.png').convert('RGB'))
        dest = ROOT / f'public/icons/variants/{name}'
        dest.mkdir(parents=True, exist_ok=True)
        for filename, size in [('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512)]:
            save(card, dest / filename, size)
        # Extend edge colors behind an 80% version of the card; the artwork is
        # inside the central 80% diameter circle, including on circular launchers.
        maskable = card.resize((512, 512), Image.Resampling.LANCZOS)
        bg = Image.new('RGB', (512, 512), card.getpixel((card.width//2, 20)))
        safe = maskable.resize((408, 408), Image.Resampling.LANCZOS)
        bg.paste(safe, (52, 52))
        save(bg, dest / 'icon-maskable-512.png', 512)
        if name == 'flame':
            for p in dest.glob('*.png'):
                (ROOT / 'public/icons' / p.name).write_bytes(p.read_bytes())
            # Symbol only: excludes both wordmarks at favicon sizes.
            symbol = card.crop((int(card.width*.15), int(card.height*.09), int(card.width*.85), int(card.height*.62)))
            canvas = Image.new('RGB', (card.width, card.width), card.getpixel((card.width//2, 20)))
            symbol.thumbnail((int(card.width*.86), int(card.width*.86)), Image.Resampling.LANCZOS)
            canvas.paste(symbol, ((card.width-symbol.width)//2, (card.width-symbol.height)//2))
            for size in (32, 48):
                save(canvas, ROOT / f'public/icons/favicon-{size}.png', size)
        x, y = (i % 3)*200+10, (i//3)*220+10
        overview.paste(Image.open(dest / 'apple-touch-icon.png').convert('RGB'), (x, y))
        ImageDraw.Draw(overview).text((x, y+187), name, fill='black')
    temp = ROOT / '.tmp/app-icons'
    temp.mkdir(parents=True, exist_ok=True)
    overview.save(temp / 'overview.png', optimize=True)


if __name__ == '__main__':
    main()
