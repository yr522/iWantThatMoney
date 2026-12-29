import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PLAZA_MENU_HOTKEYS,
  PLAZA_RESERVED_KEYS,
  getMenuHotkeyLabel,
  menuHotkeyOf,
  resolveHotkeyAction,
  withHotkey,
} from '../src/components/windowHotkeys';
import {
  CASCADE_SLOTS,
  CASCADE_STEP_PX,
  WINDOW_BASE_Z,
  cascadeOffset,
  stackFocus,
  stackHas,
  stackNextSlot,
  stackRegister,
  stackSlot,
  stackTop,
  stackUnregister,
  stackZIndex,
  type WindowStackState,
} from '../src/components/windowStackModel';

test('every menu has its own key, and no menu has two', () => {
  const codes = PLAZA_MENU_HOTKEYS.map((h) => h.code);
  const ids = PLAZA_MENU_HOTKEYS.map((h) => h.id);
  assert.equal(new Set(codes).size, codes.length);
  assert.equal(new Set(ids).size, ids.length);
  // The shown letter is the physical key.
  for (const h of PLAZA_MENU_HOTKEYS) assert.equal(h.code, `Key${h.key}`);
});

test('no menu key takes a key the plaza or the fields already use', () => {
  const reserved = new Set(PLAZA_RESERVED_KEYS);
  for (const key of ['W', 'A', 'S', 'D', 'Z', 'X', 'V']) assert.ok(reserved.has(`Key${key}`), key);
  for (const n of [1, 2, 3, 4, 5]) assert.ok(reserved.has(`Digit${n}`));
  for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space', 'Escape']) assert.ok(reserved.has(k), k);
  const clashes = PLAZA_MENU_HOTKEYS.filter((h) => reserved.has(h.code));
  assert.deepEqual(clashes, []);
});

test('the agreed key opens each menu', () => {
  const byId = Object.fromEntries(PLAZA_MENU_HOTKEYS.map((h) => [h.id, h.key]));
  assert.deepEqual(byId, {
    bag: 'I', myInfo: 'P', skill: 'K', quest: 'Q', lifeLicense: 'L', wardrobe: 'U', enhance: 'G',
    shop: 'B', craft: 'N', dismantle: 'H', mail: 'M', event: 'Y', notice: 'T', settings: 'O', pet: 'F',
  });
});

test('a key is found by its physical code, and by its letter only when there is no code', () => {
  assert.equal(menuHotkeyOf({ code: 'KeyI', key: 'ㅑ' })?.id, 'bag'); // Korean layout, same key
  assert.equal(menuHotkeyOf({ code: '', key: 'I' })?.id, 'bag');
  assert.equal(menuHotkeyOf({ code: '', key: 'i' })?.id, 'bag');
  assert.equal(menuHotkeyOf({ code: 'KeyW', key: 'w' }), undefined);
  assert.equal(menuHotkeyOf({ code: 'Digit1', key: 'i' }), undefined); // a code always wins
});

test('buttons show their shortcut quietly', () => {
  assert.equal(getMenuHotkeyLabel('bag'), 'I');
  assert.equal(withHotkey('가방', 'bag'), '가방 (I)');
  assert.equal(withHotkey('장비 판매', 'dismantle'), '장비 판매 (H)');
});

test('a menu key opens a closed window, brings a hidden one to the front, and closes the one on top', () => {
  assert.equal(resolveHotkeyAction({ isOpen: false, isTop: false }), 'open');
  assert.equal(resolveHotkeyAction({ isOpen: false, isTop: true }), 'open');
  assert.equal(resolveHotkeyAction({ isOpen: true, isTop: false }), 'focus');
  assert.equal(resolveHotkeyAction({ isOpen: true, isTop: true }), 'close');
});

test('windows stack in the order they open, and a focused one comes to the front', () => {
  let s: WindowStackState = [];
  s = stackRegister(s, 'bag');
  s = stackRegister(s, 'myInfo');
  s = stackRegister(s, 'quest');
  assert.deepEqual(s.map((e) => e.id), ['bag', 'myInfo', 'quest']);
  assert.equal(stackTop(s), 'quest');

  s = stackFocus(s, 'bag');
  assert.deepEqual(s.map((e) => e.id), ['myInfo', 'quest', 'bag']);
  assert.equal(stackTop(s), 'bag');

  // Registering an open id again only brings it to the front; it is never there twice.
  s = stackRegister(s, 'quest');
  assert.deepEqual(s.map((e) => e.id), ['myInfo', 'bag', 'quest']);

  s = stackUnregister(s, 'quest');
  assert.equal(stackTop(s), 'bag');
  assert.equal(stackHas(s, 'quest'), false);
  s = stackUnregister(stackUnregister(s, 'bag'), 'myInfo');
  assert.equal(stackTop(s), null);
});

test('nothing changes for a window already on top or not open', () => {
  const s = stackRegister(stackRegister([], 'bag'), 'craft');
  assert.equal(stackFocus(s, 'craft'), s);
  assert.equal(stackFocus(s, 'nope'), s);
  assert.equal(stackUnregister(s, 'nope'), s);
});

test('z-index grows from the back to the front, above the HUD', () => {
  let s: WindowStackState = ['bag', 'shop', 'craft'].reduce<WindowStackState>(stackRegister, []);
  assert.deepEqual(['bag', 'shop', 'craft'].map((id) => stackZIndex(s, id)), [WINDOW_BASE_Z, WINDOW_BASE_Z + 1, WINDOW_BASE_Z + 2]);
  s = stackFocus(s, 'bag');
  assert.ok(stackZIndex(s, 'bag') > stackZIndex(s, 'craft'));
  assert.ok(stackZIndex(s, 'craft') > stackZIndex(s, 'shop'));
  assert.ok(WINDOW_BASE_Z > 20);
  // Not registered yet (the first render of a new window): drawn on top of all.
  assert.equal(stackZIndex(s, 'mail'), WINDOW_BASE_Z + 3);
});

test('new windows cascade, take the first free slot, and keep it while open', () => {
  let s: WindowStackState = [];
  s = stackRegister(s, 'a');
  s = stackRegister(s, 'b');
  s = stackRegister(s, 'c');
  assert.deepEqual(['a', 'b', 'c'].map((id) => stackSlot(s, id)), [0, 1, 2]);
  assert.deepEqual(cascadeOffset(stackSlot(s, 'a')), { x: 0, y: 0 });
  assert.deepEqual(cascadeOffset(stackSlot(s, 'c')), { x: 2 * CASCADE_STEP_PX, y: 2 * CASCADE_STEP_PX });

  // Focus does not move a window to another slot.
  s = stackFocus(s, 'a');
  assert.equal(stackSlot(s, 'a'), 0);

  // A closed window frees its slot, and the next window takes it rather than landing on an open one.
  s = stackUnregister(s, 'b');
  assert.equal(stackNextSlot(s), 1);
  s = stackRegister(s, 'd');
  assert.equal(stackSlot(s, 'd'), 1);
  assert.equal(new Set(s.map((e) => e.slot)).size, s.length);
});

test('the cascade starts over after the last slot', () => {
  assert.deepEqual(cascadeOffset(CASCADE_SLOTS), cascadeOffset(0));
  assert.deepEqual(cascadeOffset(CASCADE_SLOTS + 2), cascadeOffset(2));
  assert.deepEqual(cascadeOffset(CASCADE_SLOTS - 1), { x: (CASCADE_SLOTS - 1) * CASCADE_STEP_PX, y: (CASCADE_SLOTS - 1) * CASCADE_STEP_PX });
});
