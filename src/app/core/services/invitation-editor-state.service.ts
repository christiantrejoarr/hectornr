import { Injectable, computed, signal } from '@angular/core';
import {
  ButtonStyle,
  COLOR_PALETTES,
  ColorPalette,
  ContentSection,
  CoverTextAdjust,
  InvitationState,
  SectionCopyKey,
  TextPos,
  createInitialInvitationState,
} from '../models/invitation-editor.model';
import { suggestPalettesFromImage } from '../utils/color-from-image';

/**
 * Estado global del editor. Las pestañas leen/escriben aquí;
 * la previsualización se deriva con signals.
 */
@Injectable()
export class InvitationEditorStateService {
  private readonly _state = signal<InvitationState>(createInitialInvitationState());

  readonly state = this._state.asReadonly();

  readonly palette = computed(() => {
    const s = this._state();
    return (
      s.suggestedPalettes.find((p) => p.id === s.paletteId) ||
      COLOR_PALETTES.find((p) => p.id === s.paletteId) ||
      COLOR_PALETTES[1]
    );
  });

  readonly sectionCopy = computed(() => this._state().sectionCopy);

  readonly previewDateLabel = computed(() => {
    const s = this._state();
    if (s.displayDate.trim()) return s.displayDate;
    if (!s.date) return '';
    const [y, m, d] = s.date.split('-');
    if (!y || !m || !d) return s.date;
    return `${d}.${m}.${y}`;
  });

  readonly sharePreview = computed(() => {
    const s = this._state();
    const title =
      s.shareTitle.trim() ||
      [s.name, s.secondaryText, this.previewDateLabel()].filter(Boolean).join(' · ');
    const description =
      s.shareDescription.trim() ||
      (s.name ? `Te esperamos en ${s.name}.` : 'Te esperamos.');
    return { title, description, image: s.backgroundImageUrl };
  });

  patch(partial: Partial<InvitationState>): void {
    this._state.update((curr) => ({ ...curr, ...partial }));
  }

  reset(partial?: Partial<InvitationState>): void {
    this._state.set(createInitialInvitationState(partial));
  }

  setSections(sections: ContentSection[]): void {
    this.patch({ sections });
  }

  toggleSection(id: string): void {
    this._state.update((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s,
      ),
    }));
  }

  patchSectionCopy(key: SectionCopyKey, value: string): void {
    this._state.update((curr) => ({
      ...curr,
      sectionCopy: { ...curr.sectionCopy, [key]: value },
    }));
  }

  /** Actualiza un color de la paleta activa (crea copia editable si era preset). */
  updateActivePaletteColor(index: number, color: string): void {
    if (index < 0 || index > 3) return;
    this._state.update((curr) => {
      const active =
        curr.suggestedPalettes.find((p) => p.id === curr.paletteId) ||
        COLOR_PALETTES.find((p) => p.id === curr.paletteId);
      if (!active) return curr;

      const colors = [...active.colors];
      colors[index] = color;

      const inSuggested = curr.suggestedPalettes.some((p) => p.id === curr.paletteId);
      if (inSuggested) {
        return {
          ...curr,
          suggestedPalettes: curr.suggestedPalettes.map((p) =>
            p.id === curr.paletteId ? { ...p, colors } : p,
          ),
        };
      }

      // Preset → clonar a paleta custom para no mutar el catálogo.
      const customId = `custom-${curr.paletteId}`;
      const custom: ColorPalette = {
        id: customId,
        name: `${active.name} · Editada`,
        colors,
        source: 'preset',
      };
      const others = curr.suggestedPalettes.filter((p) => p.id !== customId);
      return {
        ...curr,
        paletteId: customId,
        suggestedPalettes: [custom, ...others],
      };
    });
  }

  setUploadProgress(progress: number): void {
    this.patch({
      uploadProgress: progress,
      backgroundImageStatus: progress >= 100 ? 'processing' : 'uploading',
    });
  }

  setBackgroundReady(url: string): void {
    this.patch({
      backgroundImageUrl: url,
      backgroundImageStatus: 'ready',
      uploadProgress: 100,
    });
    void this.suggestPalettesFrom(url);
  }

  setBackgroundError(): void {
    this.patch({ backgroundImageStatus: 'error', uploadProgress: 0 });
  }

  patchCoverText(
    key: keyof CoverTextAdjust,
    axis: keyof TextPos,
    value: number,
  ): void {
    this._state.update((curr) => ({
      ...curr,
      coverTextAdjust: {
        ...curr.coverTextAdjust,
        [key]: { ...curr.coverTextAdjust[key], [axis]: value },
      },
    }));
  }

  patchButtonStyle(partial: Partial<ButtonStyle>): void {
    this._state.update((curr) => ({
      ...curr,
      buttonStyle: { ...curr.buttonStyle, ...partial },
    }));
  }

  addGalleryImage(url: string): void {
    this._state.update((curr) => ({
      ...curr,
      galleryImages: [...curr.galleryImages, url].slice(0, 12),
    }));
  }

  removeGalleryImage(index: number): void {
    this._state.update((curr) => ({
      ...curr,
      galleryImages: curr.galleryImages.filter((_, i) => i !== index),
    }));
  }

  /** Analiza la foto y propone 4 paletas; aplica la primera. */
  async suggestPalettesFrom(imageUrl: string): Promise<void> {
    this.patch({ paletteSuggesting: true });
    try {
      const suggested = (await suggestPalettesFromImage(imageUrl)) as ColorPalette[];
      this.patch({
        suggestedPalettes: suggested,
        paletteId: suggested[0]?.id || this._state().paletteId,
        paletteSuggesting: false,
      });
    } catch {
      this.patch({ paletteSuggesting: false, suggestedPalettes: [] });
    }
  }

  toJSON(): InvitationState {
    return structuredClone(this._state());
  }
}
