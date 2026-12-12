export interface CardLayer {
  id: string;
  type: 'background' | 'shape' | 'text' | 'button';
  name: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  fill?: string;
  text?: string;
  fontSize?: number;
  cornerRadius?: number;
  align?: 'left' | 'center';
}

export interface CardDocument {
  width: number;
  height: number;
  background: string;
  layers: CardLayer[];
}

export interface CardTemplate {
  id: string;
  name: string;
  category: string;
  document: CardDocument;
}

export const CARD_TEMPLATES: CardTemplate[] = [
  {
    id: 'clara',
    name: 'Clara',
    category: 'minimal',
    document: {
      width: 390,
      height: 720,
      background: '#0f172a',
      layers: [
        { id: 'accent', type: 'shape', name: 'Acento', x: 0, y: 0, width: 390, height: 160, fill: '#21B7E8' },
        { id: 'title', type: 'text', name: 'Nombre', x: 28, y: 200, width: 334, text: 'Tu negocio', fontSize: 34, fill: '#F8FAFC' },
        { id: 'tagline', type: 'text', name: 'Frase', x: 28, y: 260, width: 334, text: 'Lo que ofreces, en una línea', fontSize: 17, fill: '#94A3B8' },
        { id: 'cta', type: 'button', name: 'CTA', x: 28, y: 620, width: 334, height: 52, fill: '#21B7E8', cornerRadius: 26, text: 'Cotizar', fontSize: 16 },
      ],
    },
  },
  {
    id: 'vitrina',
    name: 'Vitrina',
    category: 'gallery',
    document: {
      width: 390,
      height: 720,
      background: '#111827',
      layers: [
        { id: 'hero', type: 'shape', name: 'Hero', x: 20, y: 20, width: 350, height: 280, fill: '#1F2937', cornerRadius: 16 },
        { id: 'title', type: 'text', name: 'Nombre', x: 28, y: 330, width: 334, text: 'Galería / marca', fontSize: 30, fill: '#F9FAFB' },
        { id: 'tagline', type: 'text', name: 'Frase', x: 28, y: 380, width: 334, text: 'Muestra tu trabajo y cierra por WhatsApp', fontSize: 16, fill: '#9CA3AF' },
        { id: 'cta', type: 'button', name: 'CTA', x: 28, y: 620, width: 334, height: 52, fill: '#F59E0B', cornerRadius: 12, text: 'Ver catálogo', fontSize: 16 },
      ],
    },
  },
  {
    id: 'delivery',
    name: 'Delivery',
    category: 'food',
    document: {
      width: 390,
      height: 720,
      background: '#14532D',
      layers: [
        { id: 'title', type: 'text', name: 'Nombre', x: 28, y: 80, width: 334, text: 'Tu cocina', fontSize: 38, fill: '#ECFDF5', align: 'center' },
        { id: 'tagline', type: 'text', name: 'Frase', x: 28, y: 140, width: 334, text: 'Menú, ubicación y delivery', fontSize: 17, fill: '#A7F3D0', align: 'center' },
        { id: 'cta', type: 'button', name: 'CTA', x: 28, y: 620, width: 334, height: 52, fill: '#22C55E', cornerRadius: 26, text: 'Ver menú', fontSize: 16 },
      ],
    },
  },
];

export function cloneDocument(doc: CardDocument): CardDocument {
  return structuredClone(doc);
}
