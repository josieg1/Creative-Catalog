import assert from 'node:assert/strict';
import test from 'node:test';
import { copyTextToClipboard } from './copy-to-clipboard';

test('copies the provided archive URL through the browser clipboard API', async () => {
  const copied: string[] = [];
  const clipboard = { writeText: async (text: string) => { copied.push(text); } };
  const archiveUrl = 'https://archive.example.org/original-collection';

  assert.equal(await copyTextToClipboard(archiveUrl, clipboard), true);
  assert.deepEqual(copied, [archiveUrl]);
});

test('reports failure when clipboard access is unavailable', async () => {
  assert.equal(await copyTextToClipboard('https://archive.example.org/item', null), false);
});

test('reports failure when the browser denies clipboard access', async () => {
  const clipboard = { writeText: async () => { throw new Error('NotAllowedError'); } };

  assert.equal(await copyTextToClipboard('https://archive.example.org/item', clipboard), false);
});
