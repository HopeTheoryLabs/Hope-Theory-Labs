import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMAND_ITEMS,
  filterCommands,
  shouldTriggerPaletteShortcut,
  stepCommandIndex,
} from './commandPalette';

test('filterCommands returns all commands on blank query and matches bilingual keywords', () => {
  assert.equal(filterCommands('', 'en').length, COMMAND_ITEMS.length);
  const shonchoyMatches = filterCommands('shonchoy', 'en');
  assert.equal(shonchoyMatches.length, 1);
  assert.equal(shonchoyMatches[0].id, 'work-shonchoy');

  const banglaMatches = filterCommands('মূল্য', 'bn');
  assert.ok(banglaMatches.some((item) => item.id === 'nav-pricing'));

  const multiWordMatches = filterCommands('workflow sandbox', 'en');
  assert.ok(multiWordMatches.some((item) => item.id === 'tool-sandbox'));
});

test('stepCommandIndex wraps cleanly in both directions', () => {
  assert.equal(stepCommandIndex(0, 1, 5), 1);
  assert.equal(stepCommandIndex(4, 1, 5), 0);
  assert.equal(stepCommandIndex(0, -1, 5), 4);
  assert.equal(stepCommandIndex(0, 1, 0), 0);
});

test('shouldTriggerPaletteShortcut handles Cmd+K, Ctrl+K, and slash outside inputs', () => {
  assert.equal(
    shouldTriggerPaletteShortcut({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, targetTag: 'INPUT' }),
    true,
  );
  assert.equal(
    shouldTriggerPaletteShortcut({ key: 'K', metaKey: false, ctrlKey: true, altKey: false, targetTag: 'BODY' }),
    true,
  );
  assert.equal(
    shouldTriggerPaletteShortcut({ key: '/', metaKey: false, ctrlKey: false, altKey: false, targetTag: 'BODY' }),
    true,
  );
  assert.equal(
    shouldTriggerPaletteShortcut({ key: '/', metaKey: false, ctrlKey: false, altKey: false, targetTag: 'INPUT' }),
    false,
  );
  assert.equal(
    shouldTriggerPaletteShortcut({ key: '/', metaKey: false, ctrlKey: false, altKey: false, isContentEditable: true }),
    false,
  );
});
