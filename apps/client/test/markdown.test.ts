import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown } from '../src/components/Markdown';
import { UPDATE_NOTES } from '../src/config/updateNotes';

const html = (text: string) => renderToStaticMarkup(createElement(Markdown, { text }));

test('headings, lists, bold, strikethrough and tables are drawn', () => {
  const out = html('## 점검\n\n- **중요** ~~취소~~\n\n1. 하나\n\n| 가 | 나 |\n|---|---|\n| 1 | 2 |');
  for (const part of ['<h2>점검</h2>', '<strong>중요</strong>', '<del>취소</del>', '<ol>', '<td>1</td>']) assert.ok(out.includes(part), part);
});

test('Korean text: ranges with ~ stay, bold works before a particle, line breaks are kept', () => {
  assert.ok(!html('1~2시간, 3~4마리').includes('<del>'));
  assert.ok(html('**"점검"**을 해요').includes('<strong>'));
  assert.match(html('첫 줄\n둘째 줄'), /첫 줄<br\/>\s*둘째 줄/);
});

test('HTML shows as characters, links are not clickable and pictures are not loaded', () => {
  const out = html('<script>alert(1)</script>\n\n<b>굵게</b> [여기](https://example.com/a) https://example.com/b ![그림](https://example.com/c.png) [나쁜](javascript:alert(1))');
  assert.ok(out.includes('&lt;script&gt;'));
  assert.doesNotMatch(out, /<(script|b|a|img)\b|javascript:/);
  assert.ok(out.includes('여기 (https://example.com/a)'));
  assert.equal(out.split('https://example.com/b').length, 2);
});

test('every update note has text', () => {
  for (const note of UPDATE_NOTES) assert.ok(note.body.trim(), note.title);
});
