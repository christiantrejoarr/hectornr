/** Estado global del editor de tarjeta/invitación digital (producto propio). */

export type EditorTab = 'evento' | 'diseno' | 'contenido' | 'enlace';

export type EventType =
  | 'xv'
  | 'boda'
  | 'cumple'
  | 'corporativo'
  | 'otro';

export type CoverTemplateId =
  | 'clasico'
  | 'iniciales'
  | 'fecha'
  | 'galeria'
  | 'cuadrantes'
  | 'editorial'
  | 'base'
  | 'difuso';

export type ColorPaletteId = string;

export type BgStyle = 'oscuro' | 'difuso';

export interface ColorPalette {
  id: ColorPaletteId;
  name: string;
  colors: string[];
  source?: 'preset' | 'image';
}

export interface ContentSection {
  id: string;
  label: string;
  icon: string;
  enabled: boolean;
}

/** Textos de secciones (editables en preview; no tienen inputs en el panel). */
export interface SectionCopy {
  countdownTitle: string;
  ceremonyTitle: string;
  ceremonyPlace: string;
  ceremonyAddr: string;
  ceremonyLink: string;
  partyTitle: string;
  partyPlace: string;
  partyAddr: string;
  partyLink: string;
  infoTitle: string;
  giftsTitle: string;
  giftsBody: string;
  dressTitle: string;
  dressBody: string;
  rsvpTitle: string;
  rsvpLead: string;
  rsvpCta: string;
  galleryTitle: string;
  tipsTitle: string;
  tipsLead: string;
  itineraryTitle: string;
}

export type SectionCopyKey = keyof SectionCopy;

export const DEFAULT_SECTION_COPY: SectionCopy = {
  countdownTitle: 'Cuenta regresiva',
  ceremonyTitle: 'Ceremonía',
  ceremonyPlace: 'Lugar del evento',
  ceremonyAddr: 'Agrega la dirección aquí',
  ceremonyLink: 'Ubicación →',
  partyTitle: 'Fiesta',
  partyPlace: 'Recepción',
  partyAddr: 'Detalles de salón / venue',
  partyLink: 'Ubicación →',
  infoTitle: 'Información útil',
  giftsTitle: 'Regalos',
  giftsBody: 'Mesa de regalos y sobres el día del evento.',
  dressTitle: 'Código de vestimenta',
  dressBody: 'Cóctel. Personaliza este texto.',
  rsvpTitle: 'Confirmación de asistencia',
  rsvpLead: 'Completa el formulario para confirmar.',
  rsvpCta: 'Confirmar asistencia',
  galleryTitle: 'Galería',
  tipsTitle: 'Sugerencias',
  tipsLead: 'Ideas para invitados (hospedaje, estacionamiento…).',
  itineraryTitle: 'Itinerario',
};

export interface ImageAdjust {
  positionX: number; // %
  positionY: number; // %
  size: number; // % background-size
  opacity: number; // 0-1 overlay intensity related
}

/** Posición (%) de cada texto de portada (como el ajuste de imagen). */
export interface TextPos {
  x: number;
  y: number;
}

export interface CoverTextAdjust {
  date: TextPos;
  title: TextPos;
  event: TextPos;
  time: TextPos;
}

export type ButtonShape = 'pill' | 'rounded' | 'square';

export interface ButtonStyle {
  shape: ButtonShape;
  background: string;
  text: string;
  border: string;
}

export interface InvitationState {
  // Evento
  eventType: EventType;
  /** Cuando eventType === 'otro' */
  customEventType: string;
  name: string;
  date: string; // yyyy-mm-dd
  startTime: string; // HH:mm

  // Diseño
  coverTemplateId: CoverTemplateId;
  paletteId: ColorPaletteId;
  /** Paletas generadas automáticamente desde la foto subida (máx. 4). */
  suggestedPalettes: ColorPalette[];
  paletteSuggesting: boolean;
  backgroundImageUrl: string | null;
  backgroundImageStatus: 'idle' | 'uploading' | 'processing' | 'ready' | 'error';
  uploadProgress: number;
  bgStyle: BgStyle;
  intensity: number; // 0-100
  showLines: boolean;
  secondaryText: string;
  displayDate: string;
  typography: string;
  musicUrl: string | null;
  imageAdjust: ImageAdjust;
  coverTextAdjust: CoverTextAdjust;
  buttonStyle: ButtonStyle;

  // Contenido
  sections: ContentSection[];
  /** Copy editable desde la preview (sin inputs en el panel). */
  sectionCopy: SectionCopy;
  /** Fotos de la galería / carrusel. */
  galleryImages: string[];

  // Enlace
  slug: string;
  shareTitle: string;
  shareDescription: string;
  autoImage: boolean;
  /** URLs de mapas (obligatorias para los links de ubicación). */
  ceremonyMapsUrl: string;
  partyMapsUrl: string;
}

export const DEFAULT_SECTIONS: ContentSection[] = [
  { id: 'countdown', label: 'Cuenta regresiva', icon: '⏱', enabled: true },
  { id: 'details', label: 'Detalles del evento', icon: '📍', enabled: true },
  { id: 'info', label: 'Información útil', icon: 'ℹ', enabled: true },
  { id: 'rsvp', label: 'Confirmación de asistencia', icon: '✓', enabled: true },
  { id: 'gallery', label: 'Galería de fotos', icon: '🖼', enabled: true },
  { id: 'tips', label: 'Sugerencias', icon: '💬', enabled: false },
  { id: 'itinerary', label: 'Itinerario y horarios', icon: '🗓', enabled: false },
];

export const DEFAULT_COVER_TEXT_ADJUST: CoverTextAdjust = {
  date: { x: 50, y: 28 },
  title: { x: 50, y: 46 },
  event: { x: 50, y: 58 },
  time: { x: 50, y: 68 },
};

export const DEFAULT_BUTTON_STYLE: ButtonStyle = {
  shape: 'pill',
  background: '#21B7E8',
  text: '#041018',
  border: 'transparent',
};

export const COVER_TEMPLATES: { id: CoverTemplateId; name: string }[] = [
  { id: 'clasico', name: 'Clásico' },
  { id: 'iniciales', name: 'Iniciales' },
  { id: 'fecha', name: 'Fecha' },
  { id: 'galeria', name: 'Galería' },
  { id: 'cuadrantes', name: 'Cuadrantes' },
  { id: 'editorial', name: 'Editorial' },
  { id: 'base', name: 'Base' },
  { id: 'difuso', name: 'Difuso' },
];

export interface TypographyOption {
  id: string;
  name: string;
  /** CSS font-family value */
  family: string;
  weight?: number | string;
  transform?: 'uppercase' | 'none';
  letterSpacing?: string;
  sample?: string;
}

/** Tipografías disponibles en el editor (vista previa + portada). */
export const TYPOGRAPHY_OPTIONS: TypographyOption[] = [
  {
    id: 'display',
    name: 'Montserrat',
    family: '"Montserrat", system-ui, sans-serif',
    weight: 300,
    transform: 'uppercase',
    letterSpacing: '.04em',
  },
  {
    id: 'bebas',
    name: 'Bebas Neue',
    family: '"Bebas Neue", sans-serif',
    weight: 400,
    transform: 'uppercase',
    letterSpacing: '.06em',
  },
  {
    id: 'playfair',
    name: 'Playfair Display',
    family: '"Playfair Display", Georgia, serif',
    weight: 500,
    transform: 'none',
    letterSpacing: '.01em',
  },
  {
    id: 'cormorant',
    name: 'Cormorant',
    family: '"Cormorant Garamond", Georgia, serif',
    weight: 500,
    transform: 'none',
    letterSpacing: '.02em',
  },
  {
    id: 'cinzel',
    name: 'Cinzel',
    family: '"Cinzel", Georgia, serif',
    weight: 500,
    transform: 'uppercase',
    letterSpacing: '.12em',
  },
  {
    id: 'great-vibes',
    name: 'Great Vibes',
    family: '"Great Vibes", cursive',
    weight: 400,
    transform: 'none',
    letterSpacing: '0',
  },
  {
    id: 'dancing',
    name: 'Dancing Script',
    family: '"Dancing Script", cursive',
    weight: 600,
    transform: 'none',
    letterSpacing: '0',
  },
  {
    id: 'parisienne',
    name: 'Parisienne',
    family: '"Parisienne", cursive',
    weight: 400,
    transform: 'none',
    letterSpacing: '0',
  },
  {
    id: 'lora',
    name: 'Lora',
    family: '"Lora", Georgia, serif',
    weight: 500,
    transform: 'none',
    letterSpacing: '.01em',
  },
  {
    id: 'raleway',
    name: 'Raleway',
    family: '"Raleway", system-ui, sans-serif',
    weight: 300,
    transform: 'uppercase',
    letterSpacing: '.08em',
  },
  {
    id: 'josefin',
    name: 'Josefin Sans',
    family: '"Josefin Sans", system-ui, sans-serif',
    weight: 300,
    transform: 'uppercase',
    letterSpacing: '.1em',
  },
  {
    id: 'oswald',
    name: 'Oswald',
    family: '"Oswald", system-ui, sans-serif',
    weight: 400,
    transform: 'uppercase',
    letterSpacing: '.06em',
  },
  {
    id: 'serif',
    name: 'Serif elegante',
    family: 'Georgia, "Times New Roman", serif',
    weight: 500,
    transform: 'none',
    letterSpacing: '.01em',
  },
  {
    id: 'sans',
    name: 'Sans limpia',
    family: 'system-ui, "Segoe UI", sans-serif',
    weight: 400,
    transform: 'none',
    letterSpacing: '0',
  },
];

export const COLOR_PALETTES: ColorPalette[] = [
  { id: 'calida', name: 'Cálida', colors: ['#2a1a1a', '#c9a27a', '#f3e7dc', '#8b5a4a'], source: 'preset' },
  { id: 'noche', name: 'Noche', colors: ['#0b1020', '#21B7E8', '#e8eefc', '#3a4a6a'], source: 'preset' },
  { id: 'menta', name: 'Menta', colors: ['#0f2922', '#63f5d0', '#ecfdf5', '#1f6f5a'], source: 'preset' },
  { id: 'arena', name: 'Arena', colors: ['#1c1917', '#d6b98c', '#faf6f1', '#78716c'], source: 'preset' },
];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  xv: 'Mis XV',
  boda: 'Nuestra boda',
  cumple: 'Mi cumpleaños',
  corporativo: 'Evento corporativo',
  otro: 'Evento especial',
};

export function createInitialInvitationState(partial?: Partial<InvitationState>): InvitationState {
  return {
    eventType: 'corporativo',
    customEventType: '',
    name: '',
    date: '',
    startTime: '17:30',
    coverTemplateId: 'clasico',
    paletteId: 'noche',
    suggestedPalettes: [],
    paletteSuggesting: false,
    backgroundImageUrl: null,
    backgroundImageStatus: 'idle',
    uploadProgress: 0,
    bgStyle: 'oscuro',
    intensity: 30,
    showLines: false,
    secondaryText: EVENT_TYPE_LABELS.corporativo,
    displayDate: '',
    typography: 'display',
    musicUrl: null,
    imageAdjust: { positionX: 50, positionY: 50, size: 100, opacity: 1 },
    coverTextAdjust: structuredClone(DEFAULT_COVER_TEXT_ADJUST),
    buttonStyle: { ...DEFAULT_BUTTON_STYLE },
    sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
    sectionCopy: { ...DEFAULT_SECTION_COPY },
    galleryImages: [],
    slug: '',
    shareTitle: '',
    shareDescription: '',
    autoImage: true,
    ceremonyMapsUrl: '',
    partyMapsUrl: '',
    ...partial,
  };
}
