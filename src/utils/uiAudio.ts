export type UiSoundKind = 'hover' | 'click' | 'cta' | 'tab' | 'tick' | 'cardHover';

export interface SoundToneSpec {
  type: OscillatorType;
  startFreqHz: number;
  endFreqHz: number;
  durationSec: number;
  peakGain: number;
  attackSec: number;
  delaySec?: number;
}

export interface SoundProfile {
  cooldownMs: number;
  filterCutoffHz: number;
  tones: readonly SoundToneSpec[];
}

export const UI_SOUND_MUTE_STORAGE_KEY = 'htl_sound_muted';

export const UI_SOUND_PROFILES: Record<UiSoundKind, SoundProfile> = {
  hover: {
    cooldownMs: 140,
    filterCutoffHz: 2600,
    tones: [
      {
        type: 'sine',
        startFreqHz: 860,
        endFreqHz: 1140,
        durationSec: 0.045,
        peakGain: 0.022,
        attackSec: 0.004,
      },
    ],
  },
  click: {
    cooldownMs: 45,
    filterCutoffHz: 3200,
    tones: [
      {
        type: 'triangle',
        startFreqHz: 520,
        endFreqHz: 260,
        durationSec: 0.058,
        peakGain: 0.048,
        attackSec: 0.003,
      },
      {
        type: 'sine',
        startFreqHz: 1040,
        endFreqHz: 1320,
        durationSec: 0.046,
        peakGain: 0.02,
        attackSec: 0.003,
        delaySec: 0.006,
      },
    ],
  },
  cta: {
    cooldownMs: 60,
    filterCutoffHz: 3600,
    tones: [
      {
        type: 'sine',
        startFreqHz: 587.33,
        endFreqHz: 659.25,
        durationSec: 0.072,
        peakGain: 0.036,
        attackSec: 0.005,
      },
      {
        type: 'sine',
        startFreqHz: 880,
        endFreqHz: 1174.66,
        durationSec: 0.092,
        peakGain: 0.026,
        attackSec: 0.004,
        delaySec: 0.024,
      },
    ],
  },
  tab: {
    cooldownMs: 35,
    filterCutoffHz: 2800,
    tones: [
      {
        type: 'sine',
        startFreqHz: 420,
        endFreqHz: 860,
        durationSec: 0.034,
        peakGain: 0.034,
        attackSec: 0.0025,
      },
    ],
  },
  tick: {
    cooldownMs: 45,
    filterCutoffHz: 2400,
    tones: [
      {
        type: 'triangle',
        startFreqHz: 1180,
        endFreqHz: 740,
        durationSec: 0.018,
        peakGain: 0.018,
        attackSec: 0.0015,
      },
    ],
  },
  cardHover: {
    cooldownMs: 160,
    filterCutoffHz: 2100,
    tones: [
      {
        type: 'sine',
        startFreqHz: 680,
        endFreqHz: 820,
        durationSec: 0.032,
        peakGain: 0.012,
        attackSec: 0.004,
      },
    ],
  },
};

export const UI_SOUND_IGNORE_SELECTOR = '.floating-whatsapp, [data-sound="off"]';

export const CTA_SOUND_SELECTOR = [
  '[data-sound="cta"]',
  '.cta',
  '.primary-cta',
  '.nav-contact',
  '.sandbox-approve-btn',
  '.shonchoy-record-btn',
  '.game-preview-cta',
  '.newsletter-submit-btn',
  '.blog-save-btn',
  '.scope-carry-btn',
].join(', ');

export const TAB_SOUND_SELECTOR = [
  '[data-sound="tab"]',
  '[role="tab"]',
  '.lang-switch-btn',
  '.currency-switch-btn',
  '.sandbox-tab-btn',
  '.scope-track-btn',
  '.scope-pace-btn',
  '.scope-mod-btn',
  '.roi-seg-btn',
  '.pricing-est-tab',
  '.faq-filter-btn',
  '.shonchoy-cust-btn',
  '.shonchoy-pay-btn',
  '.flow-tracer-btn',
  '.how-step',
  '.blog-tag-btn',
  '.blog-editor-tabs button',
].join(', ');

export const CARD_HOVER_SOUND_SELECTOR = [
  '[data-sound="card"]',
  '.overview-cap-card',
  '.service-card',
  '.work-card',
  '.pricing-card',
  '.blog-card',
].join(', ');

export interface SoundTargetLike {
  closest: (selector: string) => SoundTargetLike | null;
  getAttribute?: (name: string) => string | null;
  hasAttribute?: (name: string) => boolean;
  disabled?: boolean;
}

function isControlDisabled(target: SoundTargetLike): boolean {
  if (target.disabled) return true;
  if (target.hasAttribute?.('disabled')) return true;
  if (target.getAttribute?.('aria-disabled') === 'true') return true;
  return false;
}

export function resolveUiSoundForElement(target: SoundTargetLike | null): 'cta' | 'tab' | null {
  if (!target || typeof target.closest !== 'function') return null;
  if (target.closest(UI_SOUND_IGNORE_SELECTOR)) return null;

  const ctaMatch = target.closest(CTA_SOUND_SELECTOR);
  if (ctaMatch) {
    return isControlDisabled(ctaMatch) ? null : 'cta';
  }

  const tabMatch = target.closest(TAB_SOUND_SELECTOR);
  if (tabMatch) {
    return isControlDisabled(tabMatch) ? null : 'tab';
  }

  return null;
}

export function resolveCardHoverTarget(target: SoundTargetLike | null): SoundTargetLike | null {
  if (!target || typeof target.closest !== 'function') return null;
  if (target.closest(UI_SOUND_IGNORE_SELECTOR)) return null;
  return target.closest(CARD_HOVER_SOUND_SELECTOR);
}

export interface ShouldPlayOptions {
  kind: UiSoundKind;
  nowMs: number;
  lastPlayedMs: number;
  reducedMotion: boolean;
  muted?: boolean;
  cooldownMs?: number;
}

export function shouldPlayUiSound({
  kind,
  nowMs,
  lastPlayedMs,
  reducedMotion,
  muted = false,
  cooldownMs,
}: ShouldPlayOptions): boolean {
  if (reducedMotion || muted) return false;
  const limit = cooldownMs ?? UI_SOUND_PROFILES[kind].cooldownMs;
  if (lastPlayedMs >= 0 && nowMs - lastPlayedMs < limit) {
    return false;
  }
  return true;
}

export interface AudioParamLike {
  setValueAtTime: (value: number, startTime: number) => unknown;
  exponentialRampToValueAtTime: (value: number, endTime: number) => unknown;
  linearRampToValueAtTime?: (value: number, endTime: number) => unknown;
}

export interface OscillatorLike<TNode = AudioNode> {
  type: OscillatorType;
  frequency: AudioParamLike;
  connect: (destination: TNode) => unknown;
  start: (when?: number) => void;
  stop: (when?: number) => void;
  disconnect?: () => void;
  onended: ((ev: Event) => unknown) | null;
}

export interface GainNodeLike<TNode = AudioNode> {
  gain: AudioParamLike;
  connect: (destination: TNode) => unknown;
  disconnect?: () => void;
}

export interface BiquadFilterLike<TNode = AudioNode> {
  type: BiquadFilterType;
  frequency: AudioParamLike;
  connect: (destination: TNode) => unknown;
  disconnect?: () => void;
}

export interface AudioContextLike<TNode = AudioNode> {
  currentTime: number;
  state?: AudioContextState;
  destination: TNode;
  resume?: () => Promise<void>;
  createOscillator: () => OscillatorLike<TNode>;
  createGain: () => GainNodeLike<TNode> & TNode;
  createBiquadFilter?: () => BiquadFilterLike<TNode> & TNode;
}

export function scheduleUiSound<TNode>(ctx: AudioContextLike<TNode>, kind: UiSoundKind): number {
  const profile = UI_SOUND_PROFILES[kind];
  const baseTime = ctx.currentTime;
  const minGain = 0.0001;

  const filter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
  if (filter) {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(profile.filterCutoffHz, baseTime);
    filter.connect(ctx.destination);
  }
  const sink = filter ?? ctx.destination;

  for (const tone of profile.tones) {
    const startAt = baseTime + (tone.delaySec ?? 0);
    const attackEnd = startAt + tone.attackSec;
    const stopAt = startAt + tone.durationSec;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.startFreqHz, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, tone.endFreqHz), stopAt);

    gain.gain.setValueAtTime(minGain, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(minGain, tone.peakGain), attackEnd);
    gain.gain.exponentialRampToValueAtTime(minGain, stopAt);

    osc.connect(gain);
    gain.connect(sink);

    osc.onended = () => {
      osc.disconnect?.();
      gain.disconnect?.();
    };

    osc.start(startAt);
    osc.stop(stopAt + 0.005);
  }

  return profile.tones.length;
}

type WebAudioWindow = Window & {
  AudioContext?: new () => AudioContext;
  webkitAudioContext?: new () => AudioContext;
};

let sharedCtx: AudioContext | null = null;
let hasUserGesture = false;
let unlockListenersBound = false;
let globalDelegationBound = false;
let soundMutedCache: boolean | null = null;
const muteListeners = new Set<(muted: boolean) => void>();

const lastPlayedByKind: Record<UiSoundKind, number> = {
  hover: -1,
  click: -1,
  cta: -1,
  tab: -1,
  tick: -1,
  cardHover: -1,
};

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(UI_SOUND_MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isUiAudioMuted(): boolean {
  if (soundMutedCache === null) {
    soundMutedCache = readInitialMuted();
  }
  return soundMutedCache;
}

export function setUiAudioMuted(muted: boolean): void {
  soundMutedCache = Boolean(muted);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UI_SOUND_MUTE_STORAGE_KEY, soundMutedCache ? '1' : '0');
    } catch {
      /* ignore storage restrictions */
    }
  }
  for (const listener of muteListeners) {
    listener(soundMutedCache);
  }
}

export function toggleUiAudioMuted(): boolean {
  const next = !isUiAudioMuted();
  setUiAudioMuted(next);
  if (!next) {
    // Provide gentle confirmation pop when re-enabling sound
    playUiSound('tab');
  }
  return next;
}

export function subscribeUiAudioMuted(listener: (muted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const w = window as WebAudioWindow;
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (sharedCtx) return sharedCtx;
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  try {
    sharedCtx = new Ctor();
    return sharedCtx;
  } catch {
    return null;
  }
}

export function primeUiAudioOnFirstGesture(): () => void {
  if (typeof window === 'undefined' || unlockListenersBound) {
    return () => {};
  }
  unlockListenersBound = true;

  const markUnlocked = () => {
    hasUserGesture = true;
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    cleanup();
  };

  const cleanup = () => {
    window.removeEventListener('pointerdown', markUnlocked);
    window.removeEventListener('keydown', markUnlocked);
    unlockListenersBound = false;
  };

  window.addEventListener('pointerdown', markUnlocked, { passive: true });
  window.addEventListener('keydown', markUnlocked, { passive: true });
  return cleanup;
}

export function playUiSound(kind: UiSoundKind): boolean {
  if (typeof window === 'undefined') return false;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (
    !shouldPlayUiSound({
      kind,
      nowMs,
      lastPlayedMs: lastPlayedByKind[kind],
      reducedMotion: prefersReducedMotion(),
      muted: isUiAudioMuted(),
    })
  ) {
    return false;
  }

  const userActivationActive = Boolean(
    typeof navigator !== 'undefined' &&
      'userActivation' in navigator &&
      (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation
        ?.hasBeenActive,
  );

  // Avoid triggering browser autoplay warnings before any user gesture on passive hover sounds.
  if ((kind === 'hover' || kind === 'cardHover') && !hasUserGesture && !userActivationActive) {
    return false;
  }

  if (kind !== 'hover' && kind !== 'cardHover') {
    hasUserGesture = true;
  }

  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  try {
    lastPlayedByKind[kind] = nowMs;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          scheduleUiSound<AudioNode>(ctx, kind);
        })
        .catch(() => {});
      return true;
    }
    scheduleUiSound<AudioNode>(ctx, kind);
    return true;
  } catch {
    return false;
  }
}

export function installGlobalUiAudio(): () => void {
  if (typeof document === 'undefined' || globalDelegationBound) {
    return () => {};
  }
  globalDelegationBound = true;
  const cleanupPrime = primeUiAudioOnFirstGesture();
  let activeCard: Element | null = null;

  const handleClick = (event: MouseEvent) => {
    const rawTarget = event.target;
    if (!rawTarget || typeof (rawTarget as Element).closest !== 'function') return;
    const soundKind = resolveUiSoundForElement(rawTarget as Element);
    if (soundKind) {
      playUiSound(soundKind);
    }
  };

  const handlePointerOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rawTarget = event.target;
    if (!rawTarget || typeof (rawTarget as Element).closest !== 'function') return;
    const card = resolveCardHoverTarget(rawTarget as Element) as Element | null;
    if (card && card !== activeCard) {
      activeCard = card;
      playUiSound('cardHover');
    } else if (!card) {
      activeCard = null;
    }
  };

  document.addEventListener('click', handleClick, { capture: true, passive: true });
  document.addEventListener('pointerover', handlePointerOver, { passive: true });

  return () => {
    document.removeEventListener('click', handleClick, { capture: true });
    document.removeEventListener('pointerover', handlePointerOver);
    cleanupPrime();
    globalDelegationBound = false;
  };
}
