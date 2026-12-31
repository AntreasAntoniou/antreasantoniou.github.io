import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);

test('/meet redirects cleanly to /book/ as single source of truth', () => {
  const meetHtml = readFileSync(new URL('meet/index.html', root), 'utf8');
  const bookHtml = readFileSync(new URL('book/index.html', root), 'utf8');

  assert.match(meetHtml, /<meta name="robots" content="noindex">/);
  assert.match(meetHtml, /<meta http-equiv="refresh" content="0; url=\/book\/">/);
  assert.match(meetHtml, /<link rel="canonical" href="https:\/\/antreas\.io\/book\/">/);
  assert.match(meetHtml, /window\.location\.replace\('\/book\/'\);/);
  assert.match(meetHtml, /<a href="\/book\/">/);

  // Confirm /book/ still points to a valid live calendar destination
  assert.match(bookHtml, /https:\/\/calendar\.app\.google\/GfthawJLrDwnsvvR9/);
});
