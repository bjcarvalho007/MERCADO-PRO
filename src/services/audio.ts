import { SoundThemeId, ActivityLogItem } from '../types';

export interface SoundThemeDefinition {
  id: SoundThemeId;
  name: string;
  description: string;
  accentColor: string;
  tag: string;
}

export const SOUND_THEMES: SoundThemeDefinition[] = [
  {
    id: 'classic',
    name: 'Clássico MercadoPro',
    description: 'Equilibrado, limpo e agradável no dia a dia',
    accentColor: '#16A36A',
    tag: 'Padrão',
  },
  {
    id: 'crystal',
    name: 'Cristal Suave',
    description: 'Toque delicado como gota de vidro e harpa',
    accentColor: '#0EA5E9',
    tag: 'Suave',
  },
  {
    id: 'bell',
    name: 'Sino de Mercado',
    description: 'Campainha brilhante para ouvir fácil de longe',
    accentColor: '#F59E0B',
    tag: 'Nítido',
  },
  {
    id: 'pop',
    name: 'Alegre & Pop',
    description: 'Notas vibrantes e animadas ao adicionar itens',
    accentColor: '#EC4899',
    tag: 'Divertido',
  },
  {
    id: 'retro',
    name: 'Retrô Game',
    description: 'Som de moeda e conquista estilo videogame',
    accentColor: '#8B5CF6',
    tag: 'Gamer',
  },
  {
    id: 'alert',
    name: 'Destaque Alto',
    description: 'Toque duplo mais forte para tela apagada ou bolso',
    accentColor: '#EF4444',
    tag: 'Forte',
  },
];

// Web Audio synthesizer with selectable sound themes and rich partner event chimes
class SoundService {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private theme: SoundThemeId = 'classic';
  private unlockBound: boolean = false;

  constructor() {
    this.bindAudioUnlock();
  }

  private bindAudioUnlock() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      this.initCtx();
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('touchstart', unlock);
        window.removeEventListener('keydown', unlock);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public setTheme(theme: SoundThemeId) {
    this.theme = theme;
  }

  public getTheme(): SoundThemeId {
    return this.theme;
  }

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number | null,
    duration: number,
    delay: number = 0,
    type: OscillatorType = 'sine',
    volume: number = 0.14
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== null && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration * 0.8);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private vibrate(pattern: number | number[]) {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore vibrate restrictions
    }
  }

  private playThemeAdd(theme: SoundThemeId, force: boolean = false) {
    if (!force && !this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      switch (theme) {
        case 'crystal':
          this.playTone(1046.5, 1318.5, 0.28, 0, 'sine', 0.11);
          this.playTone(1567.98, null, 0.32, 0.06, 'sine', 0.08);
          break;
        case 'bell':
          this.playTone(1396.91, null, 0.42, 0, 'sine', 0.16);
          this.playTone(2793.83, null, 0.26, 0, 'sine', 0.06);
          break;
        case 'pop':
          this.playTone(300, 760, 0.1, 0, 'triangle', 0.16);
          this.playTone(580, 980, 0.12, 0.07, 'sine', 0.13);
          break;
        case 'retro':
          this.playTone(987.77, null, 0.08, 0, 'square', 0.07);
          this.playTone(1318.51, null, 0.22, 0.07, 'square', 0.07);
          break;
        case 'alert':
          this.playTone(784, 1046.5, 0.16, 0, 'triangle', 0.22);
          this.playTone(1046.5, 1318.5, 0.22, 0.15, 'triangle', 0.22);
          break;
        case 'classic':
        default:
          this.playTone(320, 640, 0.13, 0, 'triangle', 0.13);
          break;
      }
    } catch {
      // Audio play blocked
    }
  }

  private playThemeCheck(theme: SoundThemeId, force: boolean = false) {
    if (!force && !this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      switch (theme) {
        case 'crystal':
          this.playTone(880, 1174.66, 0.25, 0, 'sine', 0.12);
          this.playTone(1760, null, 0.35, 0.07, 'sine', 0.08);
          break;
        case 'bell':
          this.playTone(1174.66, null, 0.38, 0, 'sine', 0.17);
          this.playTone(1760, null, 0.45, 0.08, 'sine', 0.12);
          break;
        case 'pop':
          this.playTone(523.25, 783.99, 0.12, 0, 'triangle', 0.15);
          this.playTone(783.99, 1046.5, 0.16, 0.07, 'sine', 0.14);
          break;
        case 'retro':
          this.playTone(587.33, null, 0.07, 0, 'square', 0.06);
          this.playTone(880, null, 0.08, 0.06, 'square', 0.06);
          this.playTone(1174.66, null, 0.2, 0.12, 'square', 0.07);
          break;
        case 'alert':
          this.playTone(880, null, 0.14, 0, 'sawtooth', 0.11);
          this.playTone(1174.66, null, 0.24, 0.13, 'triangle', 0.24);
          break;
        case 'classic':
        default:
          this.playTone(587.33, 880, 0.2, 0, 'sine', 0.15);
          break;
      }

      this.vibrate(30);
    } catch {
      // Audio play blocked or not supported
    }
  }

  private playThemePartnerEvent(theme: SoundThemeId, action?: ActivityLogItem['action'], force: boolean = false) {
    if (!force && !this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const isUrgentOrAdd = action === 'add_item' || action === 'join_list' || !action;

      switch (theme) {
        case 'crystal':
          this.playTone(1046.5, null, 0.35, 0, 'sine', 0.13);
          this.playTone(1318.51, null, 0.38, 0.09, 'sine', 0.12);
          this.playTone(1567.98, null, 0.48, 0.18, 'sine', 0.11);
          if (isUrgentOrAdd) this.playTone(2093, null, 0.55, 0.27, 'sine', 0.08);
          break;
        case 'bell':
          this.playTone(1046.5, null, 0.45, 0, 'sine', 0.18);
          this.playTone(2093, null, 0.28, 0, 'sine', 0.07);
          this.playTone(1318.51, null, 0.55, 0.16, 'sine', 0.19);
          this.playTone(2637.02, null, 0.35, 0.16, 'sine', 0.07);
          break;
        case 'pop':
          this.playTone(392, 659.25, 0.12, 0, 'triangle', 0.16);
          this.playTone(523.25, 783.99, 0.14, 0.09, 'triangle', 0.16);
          this.playTone(783.99, 1046.5, 0.2, 0.18, 'sine', 0.17);
          break;
        case 'retro':
          this.playTone(659.25, null, 0.07, 0, 'square', 0.07);
          this.playTone(783.99, null, 0.07, 0.06, 'square', 0.07);
          this.playTone(1046.5, null, 0.07, 0.12, 'square', 0.07);
          this.playTone(1318.51, null, 0.24, 0.18, 'square', 0.08);
          break;
        case 'alert':
          this.playTone(880, 1174.66, 0.18, 0, 'triangle', 0.26);
          this.playTone(1174.66, 1567.98, 0.22, 0.17, 'triangle', 0.28);
          this.playTone(880, 1174.66, 0.18, 0.38, 'triangle', 0.24);
          this.playTone(1174.66, 1567.98, 0.28, 0.54, 'triangle', 0.28);
          break;
        case 'classic':
        default:
          this.playTone(523.25, null, 0.2, 0, 'sine', 0.15);
          this.playTone(659.25, null, 0.22, 0.08, 'sine', 0.16);
          this.playTone(1046.5, null, 0.36, 0.16, 'sine', 0.16);
          break;
      }

      this.vibrate(theme === 'alert' ? [180, 80, 180, 80, 240] : [80, 50, 110]);
    } catch {
      // Audio play blocked
    }
  }

  public playPreview(themeId?: SoundThemeId) {
    this.playThemePartnerEvent(themeId || this.theme, 'add_item', true);
  }

  public playPartnerEventSound(action?: ActivityLogItem['action']) {
    this.playThemePartnerEvent(this.theme, action, false);
  }

  public playCheckSound() {
    this.playThemeCheck(this.theme, false);
  }

  public playAddSound() {
    this.playThemeAdd(this.theme, false);
  }

  // Budget warning chime
  public playWarningSound() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      this.playTone(440, 370, 0.28, 0, 'sawtooth', 0.1);
      this.vibrate([40, 60, 40]);
    } catch {
      // Audio play blocked
    }
  }

  // Critical Budget Exceeded Alert (dual siren pulse)
  public playAlertExceededSound() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      this.playTone(600, 450, 0.15, 0, 'sawtooth', 0.17);
      this.playTone(600, 400, 0.3, 0.16, 'sawtooth', 0.17);
      this.vibrate([100, 50, 100, 50, 150]);
    } catch {
      // Audio play blocked
    }
  }

  // Final celebration chime
  public playSuccessSound() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const notes =
        this.theme === 'crystal'
          ? [783.99, 1046.5, 1318.51, 1567.98]
          : this.theme === 'retro'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [523.25, 659.25, 783.99, 1046.5];

      const oscType: OscillatorType = this.theme === 'retro' ? 'square' : 'sine';
      const vol = this.theme === 'retro' ? 0.07 : this.theme === 'alert' ? 0.2 : 0.15;

      notes.forEach((freq, idx) => {
        this.playTone(freq, null, 0.26, idx * 0.08, oscType, vol);
      });
    } catch {
      // Audio play blocked
    }
  }

  // Harmonic gentle welcome chime on startup intro
  public playStartupIntroSound() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const notes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
      notes.forEach((freq, idx) => {
        this.playTone(freq, null, 0.5, idx * 0.07, 'sine', 0.11);
      });
    } catch {
      // Audio play blocked
    }
  }
}

export const soundService = new SoundService();
