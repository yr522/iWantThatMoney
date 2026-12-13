// Mail rules shared by the browser demo and the private server. Server storage is covered by `npm run test:private`.
import assert from 'node:assert/strict';
import { mailQuote, parcels, collectLetter, postLetter, buyPaper } from '../packages/shared/dist/index.js';

const a = buyPaper({ id: 'a', nickname: 'A', level: 1, classId: 'knight', gold: 1100, herbs: 3, wheat: 1,
  starShards: 2, foodStock: { food_stew: 1 }, potionStock: { hp_minor: 3 }, inventory: [{ id: 'test', name: 'Item', enhanceLevel: 2 }] }, 'rose');
const b = { id: 'b', nickname: 'B', level: 1, classId: 'knight', gold: 0 };
const draft = { to: 'B', title: 'Hello', body: 'Test', paper: 'rose',
  items: ['herbs', 'hp_minor', 'food_stew', 'starShards', 'gear/test'].map((key) => ({ key, qty: 1 })) };

for (const items of [[...draft.items, { key: 'wheat', qty: 1 }], [draft.items[0], draft.items[0]], [{ key: 'herbs', qty: -1 }], [{ key: 'herbs', qty: 5 }]])
  assert.throws(() => postLetter(a, b, { ...draft, items }, '1', 1));
const stock = parcels(a);
assert.equal(mailQuote(stock, []).fee, 0);
assert.equal(mailQuote(stock, [{ key: 'food_stew', qty: 1 }]).fee, 10);
assert.equal(mailQuote(stock, [{ key: 'herbs', qty: 2 }, { key: 'wheat', qty: 1 }]).fee, 1);
assert.throws(() => postLetter({ ...a, gold: 0 }, b, draft, 'x', 1), /수수료/);
assert.throws(() => postLetter(a, { ...b, blockedIds: ['a'] }, draft, 'x', 1), /전달할 수 없습니다/);
assert.throws(() => postLetter(a, { ...b, letters: Array(100).fill({}) }, draft, 'x', 1), /가득/);
assert.equal(postLetter(a, b, { ...draft, items: [] }, 'y', 1).sender.gold, a.gold);

const { sender, receiver } = postLetter(a, b, draft, 'l1', 1);
assert.equal(sender.gold, a.gold - mailQuote(stock, draft.items).fee);
assert.deepEqual([sender.papers.rose, sender.herbs, sender.inventory.length, a.herbs], [0, 2, 0, 3]);
assert.throws(() => collectLetter({ ...receiver, foodStock: { food_stew: 999 } }, 'l1'));
assert.throws(() => collectLetter(receiver, 'l1', true));
const got = collectLetter(receiver, 'l1');
assert.deepEqual([got.herbs, got.potionStock.hp_minor, got.foodStock.food_stew, got.starShards, got.inventory.length], [1, 1, 1, 1, 1]);
assert.throws(() => collectLetter(got, 'l1'));
assert.equal(collectLetter(got, 'l1', true).letters.length, 0);

const self = postLetter(a, a, { ...draft, to: 'A' }, 'l2', 1);
assert.equal(self.sender, self.receiver);
assert.equal(collectLetter(self.receiver, 'l2').herbs, a.herbs);
console.log('PASS mail fees, attachments, limits and claims');
