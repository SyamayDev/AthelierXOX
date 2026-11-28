import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_THEME,
  DEFAULT_SURROUND_THEME,
  getBoardThemeSpec,
  getSurroundThemeSpec,
  isValidBoardTheme,
  isValidSurroundTheme,
  SURROUND_THEMES,
} from './themes';

test('board and surround themes expose unique IDs and valid specs', () => {
  const boardIds = new Set(BOARD_THEMES.map((t) => t.id));
  const surroundIds = new Set(SURROUND_THEMES.map((t) => t.id));
  assert.equal(boardIds.size, BOARD_THEMES.length);
  assert.equal(surroundIds.size, SURROUND_THEMES.length);
  assert.equal(isValidBoardTheme(DEFAULT_BOARD_THEME), true);
  assert.equal(isValidSurroundTheme(DEFAULT_SURROUND_THEME), true);
  assert.equal(isValidBoardTheme('unknown-board'), false);
  assert.equal(isValidSurroundTheme('unknown-surround'), false);
});

test('getBoardThemeSpec and getSurroundThemeSpec return matching themes and safe defaults', () => {
  assert.equal(getBoardThemeSpec('magma-obsidian').name, 'Magma & Obsidian');
  assert.equal(getSurroundThemeSpec('volcano').name, 'Gunung Merapi (Volcano)');
  assert.equal(getSurroundThemeSpec('underwater').name, 'Bawah Laut (Abyssal Reef)');
  assert.equal(getSurroundThemeSpec('future').name, 'Cyber Future');
  assert.equal(getSurroundThemeSpec('prehistoric').name, 'Jaman Purba (Prehistoric)');
  assert.equal(getBoardThemeSpec('bad' as never).id, DEFAULT_BOARD_THEME);
  assert.equal(getSurroundThemeSpec('bad' as never).id, DEFAULT_SURROUND_THEME);
});
