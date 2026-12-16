import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CatalogCategory } from "@workspace/api-client-react";
import { loadPixelIconLibrary } from "@workspace/creative-catalog-design-system/components/ui/pixel-icon-library";
import { ShelfSelector } from "./shelf-selector";

Object.assign(globalThis, { React });

const categories: CatalogCategory[] = [
  {
    id: "photography",
    name: "Photography",
    count: 3,
    legacyNames: [],
    groupId: "culture-everyday-life",
    groupName: "Culture & Everyday Life",
    groupCount: 3,
    iconId: null,
  },
  {
    id: "custom-reference-shelf",
    name: "Reference Shelf",
    count: 0,
    legacyNames: [],
    groupId: "other",
    groupName: "Other",
    groupCount: 0,
    iconId: "content-files-folder-open",
  },
];

function renderSelector(props: Partial<Parameters<typeof ShelfSelector>[0]> = {}) {
  const queryClient = new QueryClient();
  const markup = renderToStaticMarkup(createElement(
    QueryClientProvider,
    { client: queryClient },
    createElement(ShelfSelector, {
      idPrefix: "test",
      value: "Reference Shelf",
      onChange: () => undefined,
      categories,
      isLoading: false,
      isError: false,
      onRetry: () => undefined,
      owner: false,
      ...props,
    }),
  ));
  queryClient.clear();
  return markup;
}

test("guests can choose existing shelves, including empty custom shelves, but cannot create one", () => {
  const markup = renderSelector();
  assert.match(markup, /<select[^>]*required/);
  assert.match(markup, /<option value="Reference Shelf" selected="">Reference Shelf<\/option>/);
  assert.match(markup, /Photography/);
  assert.doesNotMatch(markup, /button-create-test-shelf/);
});

test("owners receive the create action and failed category loading exposes a retry", () => {
  const ownerMarkup = renderSelector({ owner: true });
  assert.match(ownerMarkup, /button-create-test-shelf/);

  const failedMarkup = renderSelector({ isError: true });
  assert.match(failedMarkup, /disabled/);
  assert.match(failedMarkup, /button-retry-test-shelves/);
});

test("the persisted custom icon identifier resolves in the design-system library", async () => {
  const icons = await loadPixelIconLibrary();
  assert.equal(new Set(icons.map((icon) => icon.id)).size, icons.length);
  assert.ok(icons.some((icon) => icon.id === "content-files-folder-open"));
});
