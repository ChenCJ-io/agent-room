import test from 'node:test';
import assert from 'node:assert/strict';
import { attachmentUrl, entryFrom, formAnswers, imageKind, renderBlock, replaceBlock, slugOf } from './users-wall.mjs';

const body = `### Organization or project name

Acme, Inc.

### Website

https://acme.example

### Logo

![acme-logo](https://github.com/user-attachments/assets/0b8e0a8c-1111-2222-3333-444455556666)

### How do you run Agent Room?

Self-hosted

### What do you use it for? (optional)

_No response_

### Permission

- [X] We use Agent Room.
- [X] I am allowed to share this logo`;

test('an issue form becomes a checked entry', () => {
  const answers = formAnswers(body);
  assert.equal(answers['What do you use it for? (optional)'], '');
  const entry = entryFrom(answers, '12');
  assert.deepEqual(entry, { name: 'Acme, Inc.', url: 'https://acme.example/', logo: 'https://github.com/user-attachments/assets/0b8e0a8c-1111-2222-3333-444455556666', slug: 'acme-inc', issue: 12 });
  assert.throws(() => entryFrom({ ...answers, Website: 'http://acme.example' }, 1), /https/);
  assert.throws(() => entryFrom({ ...answers, Website: 'javascript:alert(1)' }, 1), /https/);
  assert.throws(() => entryFrom({ ...answers, Logo: '![x](https://evil.example/logo.png)' }, 1), /No logo/);
  assert.throws(() => entryFrom({ ...answers, 'Organization or project name': 'x'.repeat(61) }, 1), /60/);
});

test('logos only come from GitHub attachment hosts', () => {
  assert.equal(attachmentUrl('<img src="https://user-images.githubusercontent.com/1/a.png">'), 'https://user-images.githubusercontent.com/1/a.png');
  assert.equal(attachmentUrl('https://github.com/robinAKL/agent-room/raw/main/x.png'), null);
  assert.equal(attachmentUrl('https://github.com.evil.example/user-attachments/assets/x'), null);
});

test('the file is judged by its bytes; SVGs with scripts or links are refused', () => {
  assert.equal(imageKind(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'png');
  assert.equal(imageKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(imageKind(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), 'webp');
  assert.equal(imageKind(Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>')), 'svg');
  assert.equal(imageKind(Buffer.from('<svg><use href="#a"/></svg>')), 'svg');
  for (const bad of ['<svg onload="alert(1)"></svg>', '<svg><script>x</script></svg>', '<svg><a href="https://evil.example">x</a></svg>',
    '<svg><foreignObject/></svg>', '<html><svg></svg></html>', 'GIF89a']) {
    assert.equal(imageKind(Buffer.from(bad)), null, bad);
  }
});

test('README block: escaped, and a friendly line when empty', () => {
  assert.equal(slugOf('Ünïcode Labs!'), 'unicode-labs');
  const block = renderBlock([{ name: 'A "B" <C>', url: 'https://a.example/?x=1&y=2', file: 'a.png' }]);
  assert.match(block, /title="A &quot;B&quot; &lt;C&gt;"/);
  assert.match(block, /href="https:\/\/a\.example\/\?x=1&amp;y=2"/);
  assert.match(renderBlock([], 'zh'), /成为第一个/);
  assert.equal(replaceBlock('x\n<!-- USERS:START -->\nold\n<!-- USERS:END -->\ny', 'new'), 'x\n<!-- USERS:START -->\nnew\n<!-- USERS:END -->\ny');
  assert.throws(() => replaceBlock('no markers', 'new'), /markers/);
});
