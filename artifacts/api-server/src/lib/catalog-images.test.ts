import assert from "node:assert/strict";
import { test } from "node:test";
import { findImageCandidates, isGifUrl } from "./catalog-images";

const base = new URL("https://example.org/collection/");

test("prefers a GIF on the page over a static share image", () => {
  const html = `
    <meta property="og:image" content="/share.jpg">
    <img src="/assets/logo.gif" width="300">
    <img src="/media/animation.gif" width="480" height="360">
    <img src="/media/photo.jpg">`;
  const urls = findImageCandidates(html, base).map((candidate) => candidate.url);
  assert.deepEqual(urls, [
    "https://example.org/media/animation.gif",
    "https://example.org/share.jpg",
    "https://example.org/media/photo.jpg",
  ]);
});

test("treats og:image:type image/gif as a GIF and keeps share GIFs first", () => {
  const html = `
    <img data-src="https://cdn.example.org/b.gif">
    <meta property="og:image" content="https://cdn.example.org/render?id=4">
    <meta property="og:image:type" content="image/gif">`;
  const candidates = findImageCandidates(html, base);
  assert.equal(candidates[0].url, "https://cdn.example.org/render?id=4");
  assert.equal(candidates[0].isGif, true);
  assert.equal(candidates[1].url, "https://cdn.example.org/b.gif");
});

test("skips tiny images, icons, SVGs and data URLs", () => {
  const html = `
    <img src="/pixel.gif" width="1" height="1">
    <img src="/icons/favicon.png">
    <img src="/drawing.svg">
    <img src="data:image/gif;base64,AAAA">
    <img srcset="/large.jpg 2x, /small.jpg 1x">`;
  assert.deepEqual(findImageCandidates(html, base).map((candidate) => candidate.url), ["https://example.org/large.jpg"]);
});

test("recognizes GIF format query parameters", () => {
  assert.equal(isGifUrl("https://img.example.org/a?fm=gif"), true);
  assert.equal(isGifUrl("https://img.example.org/a.GIF"), true);
  assert.equal(isGifUrl("https://img.example.org/a.jpg"), false);
});
