import assert from 'node:assert/strict';
import test from 'node:test';
import { copyTextToClipboard, formatArchiveCopyAnnouncement } from './copy-to-clipboard';

test('copies the exact archive sourceUrl passed to it', async () => {
  let written = '';
  const ok = await copyTextToClipboard('https://archive.example.com/posters/1970', {
    writeText: async (value: string) => {
      written = value;
    },
  });

  assert.equal(ok, true);
  assert.equal(written, 'https://archive.example.com/posters/1970');
});

test('returns false cleanly when clipboard permissions are denied or unavailable', async () => {
  const denied = await copyTextToClipboard('https://archive.example.com/posters/1970', {
    writeText: async () => {
      throw new DOMException('Write permission denied.', 'NotAllowedError');
    },
  });
  assert.equal(denied, false);

  const missing = await copyTextToClipboard('https://archive.example.com/posters/1970', null);
  assert.equal(missing, false);
});

test('formats accessible announcements for both success and permission failures', () => {
  assert.equal(
    formatArchiveCopyAnnouncement('Fonts In Use', true),
    'Archive link copied for Fonts In Use.',
  );
  assert.equal(
    formatArchiveCopyAnnouncement('Fonts In Use', false),
    'Could not copy the archive link for Fonts In Use. Check browser clipboard permissions and try again.',
  );
});
