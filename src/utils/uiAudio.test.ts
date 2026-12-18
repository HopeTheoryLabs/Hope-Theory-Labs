import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_HOVER_SOUND_SELECTOR,
  CTA_SOUND_SELECTOR,
  TAB_SOUND_SELECTOR,
  UI_SOUND_IGNORE_SELECTOR,
  UI_SOUND_PROFILES,
  resolveCardHoverTarget,
  resolveUiSoundForElement,
  scheduleUiSound,
  shouldPlayUiSound,
  type AudioContextLike,
  type AudioParamLike,
  type SoundTargetLike,
} from './uiAudio';

function createMockAudioContext() {
  const events: string[] = [];
  const oscillators: Array<{ type: OscillatorType; startedAt?: number; stoppedAt?: number }> = [];

  const makeParam = (label: string): AudioParamLike => ({
    setValueAtTime(value, startTime) {
      events.push(`${label}.set(${value}@${startTime.toFixed(3)})`);
    },
    exponentialRampToValueAtTime(value, endTime) {
      events.push(`${label}.exp(${value}@${endTime.toFixed(3)})`);
    },
  });

  const ctx: AudioContextLike<unknown> = {
    currentTime: 1.0,
    destination: { kind: 'destination' },
    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: makeParam('filter.freq'),
        connect() {
          events.push('filter.connect');
        },
      };
    },
    createOscillator() {
      const record: { type: OscillatorType; startedAt?: number; stoppedAt?: number } = {
        type: 'sine',
      };
      oscillators.push(record);
      return {
        get type() {
          return record.type;
        },
        set type(next: OscillatorType) {
          record.type = next;
        },
        frequency: makeParam('osc.freq'),
        connect() {
          events.push('osc.connect');
        },
        start(when = 0) {
          record.startedAt = when;
          events.push(`osc.start(${when.toFixed(3)})`);
        },
        stop(when = 0) {
          record.stoppedAt = when;
          events.push(`osc.stop(${when.toFixed(3)})`);
        },
        onended: null,
      };
    },
    createGain() {
      return {
        gain: makeParam('gain'),
        connect() {
          events.push('gain.connect');
        },
      };
    },
  };

  return { ctx, events, oscillators };
}

function createMockElement(
  matchedSelectors: string[],
  opts?: { disabled?: boolean; ariaDisabled?: boolean },
): SoundTargetLike {
  const node: SoundTargetLike = {
    disabled: opts?.disabled,
    getAttribute(name: string) {
      if (name === 'aria-disabled' && opts?.ariaDisabled) return 'true';
      return null;
    },
    hasAttribute(name: string) {
      return name === 'disabled' && Boolean(opts?.disabled);
    },
    closest(selector: string) {
      return matchedSelectors.includes(selector) ? node : null;
    },
  };
  return node;
}

test('UI_SOUND_PROFILES keeps all interaction gains subtle and crisp', () => {
  for (const kind of ['hover', 'click', 'cta', 'tab', 'tick', 'cardHover'] as const) {
    const profile = UI_SOUND_PROFILES[kind];
    assert.ok(profile.tones.length >= 1);
    for (const tone of profile.tones) {
      assert.ok(tone.peakGain > 0 && tone.peakGain <= 0.06, `${kind} peakGain should stay subtle`);
      assert.ok(tone.durationSec > 0 && tone.durationSec <= 0.12, `${kind} duration should stay crisp`);
    }
  }
});

test('shouldPlayUiSound enforces mute, reduced-motion suppression, and cooldowns across all profiles', () => {
  assert.equal(
    shouldPlayUiSound({ kind: 'cta', nowMs: 500, lastPlayedMs: -1, reducedMotion: false, muted: true }),
    false,
  );
  assert.equal(
    shouldPlayUiSound({ kind: 'tick', nowMs: 500, lastPlayedMs: -1, reducedMotion: true }),
    false,
  );
  assert.equal(
    shouldPlayUiSound({ kind: 'tick', nowMs: 520, lastPlayedMs: 500, reducedMotion: false }),
    false,
  );
  assert.equal(
    shouldPlayUiSound({ kind: 'tick', nowMs: 560, lastPlayedMs: 500, reducedMotion: false }),
    true,
  );
  assert.equal(
    shouldPlayUiSound({ kind: 'cardHover', nowMs: 600, lastPlayedMs: 500, reducedMotion: false }),
    false,
  );
  assert.equal(
    shouldPlayUiSound({ kind: 'cardHover', nowMs: 680, lastPlayedMs: 500, reducedMotion: false }),
    true,
  );
});

test('scheduleUiSound schedules distinct envelopes for cta chime, tab pop, slider tick, and card hover', () => {
  const ctaMock = createMockAudioContext();
  assert.equal(scheduleUiSound(ctaMock.ctx, 'cta'), 2);
  assert.ok((ctaMock.oscillators[1].startedAt ?? 0) > (ctaMock.oscillators[0].startedAt ?? 0));

  const tabMock = createMockAudioContext();
  assert.equal(scheduleUiSound(tabMock.ctx, 'tab'), 1);

  const tickMock = createMockAudioContext();
  assert.equal(scheduleUiSound(tickMock.ctx, 'tick'), 1);
  assert.equal(tickMock.oscillators[0].type, 'triangle');

  const cardMock = createMockAudioContext();
  assert.equal(scheduleUiSound(cardMock.ctx, 'cardHover'), 1);
  assert.equal(cardMock.oscillators[0].type, 'sine');
});

test('resolveUiSoundForElement and resolveCardHoverTarget classify targets safely', () => {
  assert.equal(resolveUiSoundForElement(null), null);
  assert.equal(resolveUiSoundForElement(createMockElement([CTA_SOUND_SELECTOR])), 'cta');
  assert.equal(resolveUiSoundForElement(createMockElement([TAB_SOUND_SELECTOR])), 'tab');
  assert.equal(
    resolveUiSoundForElement(createMockElement([UI_SOUND_IGNORE_SELECTOR, CTA_SOUND_SELECTOR])),
    null,
  );
  assert.equal(
    resolveUiSoundForElement(createMockElement([CTA_SOUND_SELECTOR], { disabled: true })),
    null,
  );
  const cardEl = createMockElement([CARD_HOVER_SOUND_SELECTOR]);
  assert.equal(resolveCardHoverTarget(cardEl), cardEl);
  assert.equal(
    resolveCardHoverTarget(createMockElement([UI_SOUND_IGNORE_SELECTOR, CARD_HOVER_SOUND_SELECTOR])),
    null,
  );
});
