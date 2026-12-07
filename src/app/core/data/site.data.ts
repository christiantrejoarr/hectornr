export const WHATSAPP_PHONE = '525513920474';

export function whatsappLink(text: string): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;
}

export const HERO_LABELS = [
  'Estratega de marca personal',
  'Conferencista',
  'Autor best seller',
  'Fundador de Quantum Studio',
] as const;

export const BRAND_LOGOS = [
  { src: 'assets/img/logos/herbalife.svg', alt: 'Herbalife' },
  { src: 'assets/img/logos/keller-williams.svg', alt: 'Keller Williams México' },
  { src: 'assets/img/logos/immunotec.svg', alt: 'Immunotec' },
  { src: 'assets/img/logos/bio4.svg', alt: 'Bio4' },
  { src: 'assets/img/logos/terramar.svg', alt: 'Terramar' },
  { src: 'assets/img/logos/omnilife.svg', alt: 'Omnilife' },
  { src: 'assets/img/logos/remax.svg', alt: 'RE/MAX' },
  { src: 'assets/img/logos/nu-skin.svg', alt: 'Nu Skin' },
] as const;

export interface ProblemCard {
  tag: string;
  tone: 'azul' | 'blanco';
  index: number;
  html: string;
}

export const PROBLEMS: ProblemCard[] = [
  {
    tag: 'Ingresos',
    tone: 'azul',
    index: 0,
    html: '<b>Agenda llena</b>, pero si dejas de dar sesiones, se para el ingreso.',
  },
  {
    tag: 'Mensaje',
    tone: 'blanco',
    index: 1,
    html: '<b>Publicas cada semana</b> y nadie sabe qué gana trabajando contigo.',
  },
  {
    tag: 'Claridad',
    tone: 'azul',
    index: 2,
    html: '<b>Sabes mucho</b>, pero al explicarlo suenas como todos los demás.',
  },
  {
    tag: 'Modelo',
    tone: 'blanco',
    index: 3,
    html: '<b>Certificaciones de sobra</b> y ningún negocio que sostenga el crecimiento.',
  },
  {
    tag: 'Autoridad',
    tone: 'azul',
    index: 4,
    html: 'Quieres <b>vender alto valor</b> sin volverte influencer.',
  },
];

export interface ProgramLevel {
  step: number;
  code: string;
  phase: string;
  name: string;
  description: string;
  note: string;
  variant: 'gratis' | 'standard' | 'destacado' | 'aplicacion' | 'cerrado';
  delay: string;
  priceUsd?: string;
  priceMxn?: string;
  priceLabel?: string;
  badge?: string;
  cta?: string;
  href?: string;
  external?: boolean;
}

export const PROGRAMS: ProgramLevel[] = [
  {
    step: 0,
    code: '01',
    phase: 'El Diagnóstico',
    name: 'Laboratorio de Marca',
    description: 'El punto de partida: descubres qué ADN de comunicación tienes y qué está frenando tus ventas.',
    note: 'Autoservicio · quiz web',
    variant: 'gratis',
    delay: '0',
    priceLabel: 'Gratis',
    cta: 'Empezar gratis',
    href: '#radar',
  },
  {
    step: 1,
    code: '02',
    phase: 'El Despertar',
    name: 'Código Interno',
    description: 'Claridad Activada. De confundido a listo para vender: comprensión, lenguaje, avatar, resultado y oferta.',
    note: 'Método C.L.A.R.O. · 4 semanas',
    variant: 'standard',
    delay: '1',
    priceUsd: '$147 USD',
    priceMxn: '$2,997 MXN',
    cta: 'Quiero Código Interno',
    href: whatsappLink('Hola Héctor, quiero información de Código Interno.'),
    external: true,
  },
  {
    step: 2,
    code: '03',
    phase: 'La Activación',
    name: 'Presencia Inevitable',
    description: 'Marca Cuántica Activada. De invisible a monetizado: identidad, posicionamiento, visibilidad y expansión.',
    note: 'Método M.A.R.C.A. · 12 semanas',
    variant: 'destacado',
    delay: '2',
    priceUsd: '$597 USD',
    priceMxn: '$11,999 MXN',
    cta: 'Quiero Presencia Inevitable',
    href: whatsappLink('Hola Héctor, quiero información de Presencia Inevitable.'),
    external: true,
  },
  {
    step: 3,
    code: '04',
    phase: 'La Materialización',
    name: 'Marca Cuántica',
    description: 'Negocio Cuántico Activado. De autoempleado a escalando: valor, estructura, nutrición, demanda y escalabilidad.',
    note: 'Método V.E.N.D.E. · llamada + setter',
    variant: 'standard',
    delay: '3',
    priceUsd: '$3,750 USD',
    priceMxn: '$35,000 MXN',
    cta: 'Quiero Marca Cuántica',
    href: whatsappLink('Hola Héctor, quiero información de Marca Cuántica.'),
    external: true,
  },
  {
    step: 4,
    code: '05',
    phase: 'La Expansión',
    name: 'Legado',
    description: 'Negocio en Expansión. Alineación, construcción, tracción, iteración, velocidad y acompañamiento — ejecutado por el equipo.',
    note: 'Método A.C.T.I.V.A. · implementación con Quantum Studio',
    variant: 'aplicacion',
    delay: '3',
    badge: 'Por aplicación',
    cta: 'Aplicar a Legado',
    href: whatsappLink('Hola Héctor, quiero aplicar a Legado.'),
    external: true,
  },
  {
    step: 5,
    code: '06',
    phase: 'El Círculo',
    name: 'Golden Group',
    description: 'Círculo cerrado. No se vende ni se aplica: se llega.',
    note: 'Se entra graduándose de Legado',
    variant: 'cerrado',
    delay: '3',
    badge: 'Solo por invitación',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: '¿Voy a tener que volverme influencer o publicar todo el día?',
    answer: 'No. El método no depende de volverte viral, publicar tres veces al día o tener una audiencia masiva. Depende de que tu posicionamiento sea claro — eso cambia tu techo de ingresos sin cambiar quién eres.',
  },
  {
    question: '¿Esto es solo teoría o realmente se implementa?',
    answer: 'Cada módulo entrega una acción concreta, no solo lenguaje bonito. Si al final de un bloque no tienes algo aplicable, no cumplió su función — así se diseñó desde el inicio.',
  },
  {
    question: '¿Tengo que exponerme más de lo que me gustaría?',
    answer: 'No se trata de fingir una personalidad exagerada ni de publicar cada detalle de tu vida privada. Se trata de posicionarte como autoridad sin convertirte en alguien que no eres.',
  },
  {
    question: 'Ya tengo certificaciones, ¿en qué es diferente esto?',
    answer: 'La mayoría de las certificaciones enseñan tácticas — visibilidad, marketing. Este método trabaja identidad y estructura: por qué esas tácticas no se sostienen si no hay un sistema de posicionamiento detrás.',
  },
  {
    question: '¿Qué tan real es el análisis de mi perfil?',
    answer: 'El Radar de Marca lee tu bio o titular público y lo cruza con tus respuestas para evaluar cinco dimensiones del método. Es un diagnóstico estratégico, no una métrica de vanidad: te dice dónde está la fuga, no cuántos likes tienes. No pedimos contraseñas ni accedemos a información privada.',
  },
];

export interface FrameworkItem {
  letter: string;
  name: string;
  text: string;
}

export const CLARO: FrameworkItem[] = [
  { letter: 'C', name: 'Comprensión', text: 'Qué sabes realmente, qué haces, qué puedes ofrecer.' },
  { letter: 'L', name: 'Lenguaje', text: 'Cómo explicas lo que haces, sin sonar complicado.' },
  { letter: 'A', name: 'Avatar', text: 'A quién ayudas y qué problema específico resuelves.' },
  { letter: 'R', name: 'Resultado', text: 'Qué transformación generas — en sus palabras, no las tuyas.' },
  { letter: 'O', name: 'Oferta base', text: 'Cómo presentas lo que haces para que se entienda y se compre.' },
];

export const MARCA: FrameworkItem[] = [
  { letter: 'M', name: 'Mensaje', text: 'Coherencia y repetición estratégica en todo lo que publicas.' },
  { letter: 'A', name: 'Autoridad', text: 'Cómo te perciben — y cómo eso se puede diseñar.' },
  { letter: 'R', name: 'Relato', text: 'El framework de historia que te hace memorable, no genérico.' },
  { letter: 'C', name: 'Comunidad', text: 'Contenido que posiciona, no solo que informa.' },
  { letter: 'A', name: 'Acción', text: 'Postura y presencia que convierten en el mundo real.' },
];

export const LOCAL_CLIENTS = [
  { name: 'Parotek', detail: 'Muebles de madera — galería, acabados y cotización directa' },
  { name: 'Esquitería Jireh', detail: 'Comida callejera — menú, ubicación y links a Rappi y Didi Food' },
  { name: 'Lumma', detail: 'Belleza y bienestar a domicilio — con la tarjeta de su fundadora' },
] as const;

export const NAV_LINKS = [
  { href: '#radar', label: 'Analiza tu perfil' },
  { href: '#quien', label: 'Quién es Héctor' },
  { href: '#marca', label: 'La marca' },
  { href: '#metodo', label: 'Método M.A.R.C.A.' },
  { href: '#programas', label: 'Programas' },
  { href: '#libro', label: 'Libro y conferencias' },
  { href: '#agencia', label: 'Agencia Quantum Studio' },
  { href: '#blog', label: 'Contenido' },
  { href: '#faq', label: 'Preguntas frecuentes' },
] as const;

export const RADAR_STEPS = [
  'Leyendo tu perfil',
  'Evaluando claridad de mensaje',
  'Midiendo autoridad percibida',
  'Revisando tus últimas publicaciones',
  'Detectando fugas de conversión',
  'Armando tu plan de 3 acciones',
] as const;
