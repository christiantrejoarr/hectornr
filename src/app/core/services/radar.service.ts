import { Injectable, signal } from '@angular/core';
import { RADAR_STEPS, whatsappLink } from '../data/site.data';

export type RadarStatus = 'idle' | 'loading' | 'analyzing' | 'done';
export type RadarNetwork = 'instagram' | 'linkedin' | 'facebook' | 'marca';

export interface RadarRequest {
  network: RadarNetwork;
  handle?: string;
  answers?: Record<string, string>;
}

export interface RadarResult {
  handle: string;
  networkLabel: string;
  score: number;
  verdict: string;
  summary: string;
  strengths: string[];
  frictions: string[];
  stats: { posts: string; followers: string; following: string } | null;
  bio: string;
  whatsapp: string;
}

const NETWORK_LABEL: Record<RadarNetwork, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  marca: 'Marca',
};

const OFFICIO: Record<string, string> = {
  coach: 'Coach o mentor',
  consultor: 'Consultor',
  servicio: 'Servicio profesional',
  otro: 'Marca propia',
};

@Injectable({ providedIn: 'root' })
export class RadarService {
  readonly status = signal<RadarStatus>('idle');
  readonly stepLabel = signal<string>(RADAR_STEPS[0]);
  readonly progress = signal(0);
  readonly result = signal<RadarResult | null>(null);

  private timer: ReturnType<typeof setTimeout> | null = null;

  analyze(request: RadarRequest): void {
    this.clearTimer();
    this.result.set(null);
    this.progress.set(8);
    this.stepLabel.set(RADAR_STEPS[0]);
    this.status.set('loading');

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slice = reduce ? 80 : Math.round(2700 / RADAR_STEPS.length);
    let index = 0;

    const tick = () => {
      if (index < RADAR_STEPS.length) {
        this.status.set(index === 0 ? 'loading' : 'analyzing');
        this.stepLabel.set(RADAR_STEPS[index]);
        this.progress.set(Math.round(((index + 1) / RADAR_STEPS.length) * 100));
        index += 1;
        this.timer = setTimeout(tick, slice);
        return;
      }
      this.result.set(this.mock(request));
      this.status.set('done');
    };

    tick();
  }

  reset(): void {
    this.clearTimer();
    this.status.set('idle');
    this.progress.set(0);
    this.stepLabel.set(RADAR_STEPS[0]);
    this.result.set(null);
  }

  private mock(request: RadarRequest): RadarResult {
    const handle = (request.handle ?? '').replace(/^@+/, '').trim();
    const networkLabel = NETWORK_LABEL[request.network];
    const seed = handle || request.answers?.['oficio'] || request.network;
    const score = 52 + (this.hash(seed) % 33);
    const display = handle ? `@${handle}` : (OFFICIO[request.answers?.['oficio'] ?? ''] ?? 'Tu marca');
    const freno = request.answers?.['freno'];
    const frictionLead = this.frictionFor(freno);

    return {
      handle: display,
      networkLabel,
      score,
      verdict: score >= 70
        ? 'Hay materia para vender más caro. El camino a la venta todavía no está diseñado.'
        : 'Tu perfil se entiende, pero no está vendiendo.',
      summary: handle
        ? `@${handle} comunica actividad y se ve cuidado, pero se queda en lo que eres y casi nunca dice lo que la otra persona consigue. La fuga principal no es de contenido: es de posicionamiento y de camino a la venta.`
        : 'Tu marca tiene experiencia real, pero el mensaje todavía describe el oficio y no la transformación. Sin una oferta que se entienda en cinco segundos, el contenido no tiene a dónde llevar a la gente.',
      strengths: [
        'Publicas con constancia: hay ritmo y eso ya te separa de la mayoría.',
        'La foto y el tono son coherentes con lo que dices que haces.',
        'Tienes prueba social suficiente para sostener una oferta más clara.',
      ],
      frictions: [
        frictionLead,
        'No hay una sola acción clara: el enlace no lleva a una decisión.',
        'Hablas de método y de proceso antes de que nadie sepa para qué le sirve.',
      ],
      stats: request.network === 'marca'
        ? null
        : { posts: '1,482', followers: '8,732', following: '356' },
      bio: request.network === 'marca'
        ? 'Lectura a partir de lo que contaste de tu negocio. No pedimos contraseñas ni publicamos nada.'
        : 'Coach de vida y mentor de negocios · Apasionado por ayudar a las personas a crecer · CDMX',
      whatsapp: whatsappLink(
        handle
          ? `Hola Héctor, acabo de hacer el Radar de Marca de @${handle} en ${networkLabel} y quiero mi reporte completo.`
          : 'Hola Héctor, acabo de hacer el Radar de Marca y quiero mi reporte completo.'
      ),
    };
  }

  private frictionFor(freno: string | undefined): string {
    switch (freno) {
      case 'mensaje':
        return 'Tu forma de explicarlo dice tu profesión, no el resultado que entregas.';
      case 'autoridad':
        return 'La prueba existe, pero no está puesta donde la gente decide si confía.';
      case 'oferta':
        return 'Sin un precio y un empaque claros, la conversación se queda en “luego te digo”.';
      case 'cierre':
        return 'Llegas a la conversación sin un siguiente paso que cierre la venta.';
      default:
        return 'Tu bio dice tu profesión, no el resultado que entregas.';
    }
  }

  private hash(value: string): number {
    return [...value].reduce((total, char) => total + char.charCodeAt(0), 0);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
