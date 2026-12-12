/** Extrae colores dominantes de una imagen y arma 4 paletas sugeridas. */

export interface SuggestedPalette {
  id: string;
  name: string;
  colors: string[]; // [bg, accent, text, muted]
  source: 'image';
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function toHex({ r, g, b }: Rgb): string {
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function clamp(n: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: clamp(a.r + (b.r - a.r) * t),
    g: clamp(a.g + (b.g - a.g) * t),
    b: clamp(a.b + (b.b - a.b) * t),
  };
}

function darken(c: Rgb, amount: number): Rgb {
  return mix(c, { r: 0, g: 0, b: 0 }, amount);
}

function lighten(c: Rgb, amount: number): Rgb {
  return mix(c, { r: 255, g: 255, b: 255 }, amount);
}

function saturate(c: Rgb, amount: number): Rgb {
  const gray = (c.r + c.g + c.b) / 3;
  return {
    r: clamp(gray + (c.r - gray) * (1 + amount)),
    g: clamp(gray + (c.g - gray) * (1 + amount)),
    b: clamp(gray + (c.b - gray) * (1 + amount)),
  };
}

function luminance({ r, g, b }: Rgb): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = url;
  });
}

/** Cuantiza a buckets y toma los tonos más frecuentes (ignora casi blanco/negro extremos). */
function extractDominant(img: HTMLImageElement, maxColors = 6): Rgb[] {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [{ r: 33, g: 183, b: 232 }];

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const buckets = new Map<string, { count: number; rgb: Rgb }>();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 200) continue;
    // bucket 32 niveles
    const r = data[i] & 0xe0;
    const g = data[i + 1] & 0xe0;
    const b = data[i + 2] & 0xe0;
    const lum = luminance({ r, g, b });
    if (lum < 0.06 || lum > 0.94) continue;
    const key = `${r},${g},${b}`;
    const prev = buckets.get(key);
    if (prev) prev.count += 1;
    else buckets.set(key, { count: 1, rgb: { r, g, b } });
  }

  const ranked = [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, maxColors)
    .map((x) => x.rgb);

  if (!ranked.length) {
    return [
      { r: 20, g: 24, b: 36 },
      { r: 33, g: 183, b: 232 },
      { r: 200, g: 160, b: 100 },
    ];
  }
  return ranked;
}

function pickAccent(colors: Rgb[]): Rgb {
  // Preferir el más saturado / no demasiado oscuro
  return [...colors].sort((a, b) => {
    const sat = (c: Rgb) => {
      const max = Math.max(c.r, c.g, c.b);
      const min = Math.min(c.r, c.g, c.b);
      return max === 0 ? 0 : (max - min) / max;
    };
    return sat(b) * (0.4 + luminance(b)) - sat(a) * (0.4 + luminance(a));
  })[0];
}

/**
 * Genera exactamente 4 paletas a partir de la foto:
 * 1) Oscura — fondo profundo + acento de la imagen
 * 2) Clara — fondo claro + acento
 * 3) Contraste — acento saturado sobre fondo invertido
 * 4) Suave — tonos pastel derivados
 */
export async function suggestPalettesFromImage(imageUrl: string): Promise<SuggestedPalette[]> {
  const img = await loadImage(imageUrl);
  const dominant = extractDominant(img);
  const accent = pickAccent(dominant);
  const secondary = dominant[1] ?? mix(accent, { r: 80, g: 80, b: 100 }, 0.45);
  const base = dominant.find((c) => luminance(c) < 0.45) ?? darken(accent, 0.72);

  const nightBg = darken(base, 0.55);
  const softAccent = lighten(saturate(accent, 0.25), 0.15);
  const pastelAccent = lighten(accent, 0.35);
  const warmBg = darken(mix(accent, secondary, 0.4), 0.5);

  return [
    {
      id: 'img-noche',
      name: 'De tu foto · Noche',
      source: 'image',
      colors: [toHex(nightBg), toHex(saturate(accent, 0.2)), toHex(lighten(accent, 0.82)), toHex(mix(nightBg, accent, 0.35))],
    },
    {
      id: 'img-clara',
      name: 'De tu foto · Clara',
      source: 'image',
      colors: [toHex(lighten(accent, 0.88)), toHex(darken(accent, 0.15)), toHex(darken(base, 0.35)), toHex(mix(lighten(accent, 0.7), secondary, 0.4))],
    },
    {
      id: 'img-contraste',
      name: 'De tu foto · Contraste',
      source: 'image',
      colors: [toHex(darken(secondary, 0.65)), toHex(softAccent), toHex(lighten(secondary, 0.85)), toHex(mix(secondary, accent, 0.5))],
    },
    {
      id: 'img-suave',
      name: 'De tu foto · Suave',
      source: 'image',
      colors: [toHex(warmBg), toHex(pastelAccent), toHex(lighten(warmBg, 0.78)), toHex(mix(warmBg, pastelAccent, 0.4))],
    },
  ];
}
