export type ScanAudioKind =
  | 'location'
  | 'awaiting_shelf'
  | 'success'
  | 'duplicate'
  | 'error';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay restrictions before user gesture
    });
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  peakGain = 0.14
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Emite sinais sonoros distintos para cada tipo de leitura via Web Audio API:
 * - location: duas notas quentes ascendentes (etiqueta de prateleira selecionada)
 * - awaiting_shelf: nota suave única (apenas estante lida; aguarda prateleira)
 * - success: chime agudo limpo (livro registrado na fila/acervo)
 * - duplicate: duplo bip médio (livro duplicado)
 * - error: duplo pulso grave (etiqueta inválida, ISBN inválido ou falta prateleira)
 */
export function playScanSound(kind: ScanAudioKind, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (kind) {
      case 'location':
        playTone(ctx, 523.25, 0, 0.09, 'triangle', 0.14); // C5
        playTone(ctx, 783.99, 0.095, 0.14, 'triangle', 0.16); // G5
        break;
      case 'awaiting_shelf':
        playTone(ctx, 587.33, 0, 0.14, 'sine', 0.13); // D5
        break;
      case 'success':
        playTone(ctx, 880, 0, 0.09, 'sine', 0.13); // A5
        playTone(ctx, 1174.66, 0.075, 0.12, 'sine', 0.11); // D6
        break;
      case 'duplicate':
        playTone(ctx, 440, 0, 0.1, 'triangle', 0.15); // A4
        playTone(ctx, 440, 0.13, 0.1, 'triangle', 0.15); // A4
        break;
      case 'error':
        playTone(ctx, 210, 0, 0.12, 'sawtooth', 0.08);
        playTone(ctx, 175, 0.14, 0.16, 'sawtooth', 0.08);
        break;
    }
  } catch {
    // Never interrupt scanning flow if audio fails
  }
}
