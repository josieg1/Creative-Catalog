import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

const canRunDatabaseTests = Boolean(process.env.DATABASE_URL);

describe('GET /api/catalog/items pagination', { skip: !canRunDatabaseTests }, () => {
  let server: Server | undefined;
  let baseUrl = '';
  let db!: typeof import('@workspace/db').db;
  let pool!: typeof import('@workspace/db').pool;
  let catalogItemsTable!: typeof import('@workspace/db').catalogItemsTable;
  let fixtureSourceUrls: string[] = [];

  const marker = `pagination-${process.pid}-${randomUUID().replaceAll('-', '')}`;
  const pageCategory = `Pagination ${marker}`;
  const tagCategory = `Filtered ${marker}`;
  const oneTag = `topic:${marker.slice(0, 48)}`;
  const otherTag = `format:${marker.slice(0, 48)}`;
  const mediumTag = `medium:${marker.slice(0, 48)}`;
  const placeTag = `place:${marker.slice(0, 48)}`;

  before(async () => {
    const database = await import('@workspace/db');
    db = database.db;
    pool = database.pool;
    catalogItemsTable = database.catalogItemsTable;
    const { default: app } = await import('../app');

    server = app.listen(0);
    await new Promise<void>((resolve, reject) => {
      server?.once('listening', resolve);
      server?.once('error', reject);
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind to a TCP port.');
    baseUrl = `http://127.0.0.1:${address.port}`;

    const fixtureRows = [
      ...Array.from({ length: 5 }, (_, index) => ({
        title: `${marker}-page-${String(index + 1).padStart(2, '0')}`,
        sourceUrl: `https://example.com/${marker}/page-${index + 1}`,
        category: pageCategory,
        tags: [`topic:${marker.slice(0, 48)}`],
      })),
      {
        title: `${marker}-stable-shelf`,
        sourceUrl: `https://example.com/${marker}/stable-shelf`,
        category: "Creative Tools",
        tags: [`topic:${marker.slice(0, 48)}`],
      },
      { title: `${marker}-tag-both`, sourceUrl: `https://example.com/${marker}/tag-both`, category: tagCategory, tags: [oneTag, otherTag] },
      { title: `${marker}-tag-one`, sourceUrl: `https://example.com/${marker}/tag-one`, category: tagCategory, tags: [oneTag] },
      { title: `${marker}-tag-two`, sourceUrl: `https://example.com/${marker}/tag-two`, category: tagCategory, tags: [otherTag] },
      { title: `${marker}-tag-one-more`, sourceUrl: `https://example.com/${marker}/tag-one-more`, category: tagCategory, tags: [oneTag] },
      { title: `${marker}-any-tag-both`, sourceUrl: `https://example.com/${marker}/any-tag-both`, category: tagCategory, tags: [mediumTag, placeTag] },
      { title: `${marker}-any-tag-medium`, sourceUrl: `https://example.com/${marker}/any-tag-medium`, category: tagCategory, tags: [mediumTag] },
      { title: `${marker}-any-tag-place`, sourceUrl: `https://example.com/${marker}/any-tag-place`, category: tagCategory, tags: [placeTag] },
    ];
    fixtureSourceUrls = fixtureRows.map(({ sourceUrl }) => sourceUrl);
    await db.insert(catalogItemsTable).values(fixtureRows);
  });

  after(async () => {
    if (fixtureSourceUrls.length) {
      const { inArray } = await import('drizzle-orm');
      await db.delete(catalogItemsTable).where(inArray(catalogItemsTable.sourceUrl, fixtureSourceUrls));
    }
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => error ? reject(error) : resolve());
      });
    }
    if (pool) await pool.end();
  });

  async function getTitles(params: URLSearchParams): Promise<string[]> {
    const response = await fetch(`${baseUrl}/api/catalog/items?${params.toString()}`);
    assert.equal(response.status, 200);
    const items = await response.json() as Array<{ title: string }>;
    return items.map(({ title }) => title);
  }

  test('adjacent category offsets do not overlap or skip items and allow an empty final page', async () => {
    const fetchPage = (offset: number, limit: number) => getTitles(new URLSearchParams({
      category: pageCategory,
      offset: String(offset),
      limit: String(limit),
    }));
    const first = await fetchPage(0, 2);
    const second = await fetchPage(2, 2);
    const third = await fetchPage(4, 2);
    const empty = await fetchPage(6, 2);

    assert.deepEqual(first, [
      `${marker}-page-01`,
      `${marker}-page-02`,
    ]);
    assert.deepEqual(second, [
      `${marker}-page-03`,
      `${marker}-page-04`,
    ]);
    assert.deepEqual(third, [`${marker}-page-05`]);
    assert.deepEqual(empty, []);
    assert.equal(new Set([...first, ...second, ...third]).size, 5);
  });

  test('accepts one tag and keeps that filter applied across offsets', async () => {
    const first = await getTitles(new URLSearchParams({
      tags: oneTag,
      category: tagCategory,
      offset: '0',
      limit: '2',
    }));
    const second = await getTitles(new URLSearchParams({
      tags: oneTag,
      category: tagCategory,
      offset: '2',
      limit: '2',
    }));

    assert.deepEqual(first, [`${marker}-tag-both`, `${marker}-tag-one`]);
    assert.deepEqual(second, [`${marker}-tag-one-more`]);
  });

  test('requires every selected filter tag when multiple tags are supplied', async () => {
    const matching = await getTitles(new URLSearchParams([
      ['tags', oneTag],
      ['tags', otherTag],
      ['category', tagCategory],
      ['offset', '0'],
      ['limit', '2'],
    ]));

    assert.deepEqual(matching, [`${marker}-tag-both`]);
  });

  test('matches any supplied tag across catalog tag groups', async () => {
    const matching = await getTitles(new URLSearchParams([
      ['anyTags', mediumTag],
      ['anyTags', placeTag],
      ['category', tagCategory],
      ['search', marker],
      ['limit', '20'],
    ]));

    assert.deepEqual(matching, [
      `${marker}-any-tag-both`,
      `${marker}-any-tag-medium`,
      `${marker}-any-tag-place`,
    ]);
  });

  test('filters by stable shelf ID and continues accepting legacy category names', async () => {
    const stableShelf = await getTitles(new URLSearchParams({
      shelfId: "creative-tools",
      search: marker,
    }));
    const legacyCategory = await getTitles(new URLSearchParams({
      category: "Creative Tools",
      search: marker,
    }));

    assert.deepEqual(stableShelf, [`${marker}-stable-shelf`]);
    assert.deepEqual(legacyCategory, stableShelf);
  });
});
