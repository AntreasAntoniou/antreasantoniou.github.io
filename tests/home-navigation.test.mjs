import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const nav = home.match(/<!-- Navigation -->\s*<nav class="nav">([\s\S]*?)<\/nav>/)?.[1] ?? '';

test('exposes primary sections and full menu options including demos and leadership', () => {
  for (const [href, label] of [
    ['/#building', 'Work'],
    ['/#research', 'Research'],
    ['/#demos', 'Demos'],
    ['/#outreach', 'Leadership'],
    ['/#teaching', 'Teaching'],
    ['/blog', 'Blog'],
    ['/#contact', 'Contact'],
  ]) {
    assert.ok(
      (nav.match(new RegExp(`href="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>${label}<\\/a>`, 'g')) ?? []).length >= 2,
      `${label} should appear in desktop and mobile navigation`,
    );
  }

  for (const [href, label] of [
    ['/#about', 'About'],
    ['/#publications', 'Publications'],
    ['/#experience', 'Experience'],
    ['/tali/', 'TALI Visualizer'],
    ['https://cliphoard.dev/', 'Cliphoard'],
    ['https://wikipriakon.com/', 'Wikipriakon'],
    ['/daedalus/', 'DAEDALUS'],
    ['/supervision/', 'Supervision'],
    ['/skills/', 'Agent Toolkit'],
    ['/writing/', 'Writing advice'],
  ]) {
    assert.ok(
      nav.includes(`href="${href}"`) && nav.includes(label),
      `${label} (${href}) should be reachable from the navigation menu`,
    );
  }

  assert.match(nav, /<details class="site-nav-dropdown">/);
});

test('surfaces TALI Visualizer, Cliphoard, and Wikipriakon as New items at the top of the homepage', () => {
  const hero = home.match(/<!-- Hero Section -->([\s\S]*?)<!-- About Section/)?.[1] ?? '';
  assert.match(hero, /class="hero-updates"/);
  assert.equal((hero.match(/class="hero-update"/g) ?? []).length, 3, 'should show three New spotlight items');
  assert.equal((hero.match(/hero-update__badge[^>]*>New<\/span>/g) ?? []).length, 3, 'all three spotlight items should carry a New badge');
  assert.match(hero, /TALI Visualizer/);
  assert.match(hero, /href="\/tali\/"/);
  assert.match(hero, /href="\/#demos"/);
  assert.match(hero, /Cliphoard/);
  assert.match(hero, /href="https:\/\/cliphoard\.dev\/"/);
  assert.match(hero, /href="https:\/\/github\.com\/AntreasAntoniou\/cliphoard"/);
  assert.match(hero, /Wikipriakon/);
  assert.match(hero, /href="https:\/\/wikipriakon\.com\/"/);
  assert.match(hero, /href="https:\/\/wikipriakon\.com\/open-archive"/);
});

test('makes both TALI Visualizer and Cliphoard spotlight boxes clickable across the whole card while keeping secondary actions clickable', () => {
  const heroUpdateBlock = styles.match(/\.hero-update\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(heroUpdateBlock, /position:\s*relative/, '.hero-update must establish positioning context for the stretched link');
  assert.match(heroUpdateBlock, /cursor:\s*pointer/, '.hero-update must advertise clickability with pointer cursor');

  const stretchedLinkBlock = styles.match(/\.hero-update__link::after\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(stretchedLinkBlock, /position:\s*absolute/, 'primary spotlight link must stretch across the entire card');
  assert.match(stretchedLinkBlock, /inset:\s*0/, 'stretched primary link overlay must cover the full card bounds');

  const secondaryBlock = styles.match(/\.hero-update__secondary\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(secondaryBlock, /position:\s*relative/, 'secondary actions (Demos / Source) must stack above the stretched card link');
  assert.match(secondaryBlock, /z-index:\s*[2-9]/, 'secondary actions must sit at a higher z-index than the card overlay');

  assert.match(styles, /\.hero-update:hover[\s\S]*?border-color:\s*var\(--accent\)/, 'hovering the card should highlight the border clearly');
  assert.match(styles, /\.hero-update:has\(\.hero-update__link:focus-visible\)/, 'keyboard focus on the primary link should highlight the full card');
});

test('makes DAEDALUS prominent inside current work without crowding the hero', () => {
  assert.doesNotMatch(home, /hero-daedalus/);
  assert.match(home, /<section id="building"/);
  assert.match(home, /class="programme-feature"/);
  assert.match(home, /DAEDALUS is the research programme behind that thesis/);
  assert.match(home, /Seven capabilities\. One programme\./);
  assert.match(home, /href="\/daedalus\/" class="btn-primary btn-sm programme-feature__cta"/);
  assert.match(home, /Explore DAEDALUS/);
  assert.ok(
    home.indexOf('id="building"') < home.indexOf('class="programme-feature"'),
    'The detailed DAEDALUS feature should live inside the current-work section',
  );
});

test('keeps the homepage and share metadata focused on the research agenda', () => {
  assert.doesNotMatch(home, /axiotic/i);
  assert.match(home, /My research agenda/);
  assert.match(home, /evolutionary optimisation/);
  const schema = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.jobTitle, 'AI Researcher and Engineer');
  assert.equal(schema.worksFor, undefined);
});

test('retains the about, publications, and experience content sections', () => {
  assert.match(home, /<section id="about"/);
  assert.match(home, /<section id="publications"/);
  assert.match(home, /<section id="experience"/);
});
