import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const script = readFileSync(new URL('../game-of-life.js', import.meta.url), 'utf8');

function initialSeedGenerator() {
  const source = script.match(/function createInitialSeeds\([\s\S]*?\n  \}\n\n  class GameOfLife/)?.[0]
    .replace(/\n\n  class GameOfLife$/, '');
  assert.ok(source, 'createInitialSeeds must remain a standalone, testable function');
  return Function(`return (${source})`)();
}

test('publishes only the chosen rising nature introduction', () => {
  assert.equal((home.match(/id="gol-control"/g) ?? []).length, 1);
  assert.equal((home.match(/id="gol-control-label"/g) ?? []).length, 1);
  assert.equal((home.match(/id="gol-presentation-select"/g) ?? []).length, 0);
  assert.match(home, /id="gol-presentation"[^>]+data-variant="16"/);
  assert.match(home, /Nature abhors a static portfolio\./);
  assert.doesNotMatch(home, /Sealed experiment|SEALED EXPERIMENT|gol-experiment-select|Protocol ready|Run the comparison/);
  assert.match(home, />EMERGE</);
});

test('keeps the EMERGE introduction compact in the bottom-right corner instead of a full-width bottom bar', () => {
  const variant16 = css.match(/\[data-variant="16"\]\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(variant16, /position:\s*fixed/);
  assert.match(variant16, /right:\s*1rem/);
  assert.match(variant16, /bottom:\s*1rem/);
  assert.match(variant16, /width:\s*auto/);
  assert.doesNotMatch(variant16, /width:\s*100%/);
  assert.doesNotMatch(variant16, /left:\s*0\b/);
  assert.doesNotMatch(css, /\[data-variant="11"\]|gol-presentation-picker/);
  assert.doesNotMatch(script, /PRESENTATIONS|presentationSelect|applyPresentation/);

  const started = css.match(/\.gol-presentation\.has-started\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(started, /right:\s*1rem|inset:\s*auto\s+1rem\s+1rem\s+auto/);
  assert.doesNotMatch(started, /50%/, 'active controls should stay tucked in the corner rather than floating over center content');
});

test('reveals EMERGE five seconds after the visit begins without activity resets', () => {
  assert.match(script, /discoveryDelay:\s*5000/);
  assert.match(script, /setTimeout\(\(\) => this\.revealControl\(\), CONFIG\.discoveryDelay\)/);
  assert.doesNotMatch(script, /registerActivity/);
});

test('versions the Game of Life script so returning visitors cannot keep stale reveal or reset logic', () => {
  assert.match(home, /<script src="game-of-life\.js\?v=20261217-compact-reset"><\/script>/);
});

test('provides a reset button once EMERGE stops and clears the canvas back to a fresh state', () => {
  assert.equal((home.match(/id="gol-reset"/g) ?? []).length, 1, 'should render one Reset button');
  assert.match(home, /id="gol-reset"[^>]*hidden/);
  assert.match(script, /this\.resetButton = document\.getElementById\('gol-reset'\)/);
  assert.match(script, /this\.resetButton\.addEventListener\('click', \(\) => this\.reset\(\)\)/);
  assert.match(script, /reset\(\)\s*\{[\s\S]*?this\.initGrid\(\)[\s\S]*?clearRect[\s\S]*?this\.activated = false[\s\S]*?this\.setStartInvitation\(\)/);
  assert.match(script, /setResetVisible\(true\)/, 'stopping or pausing EMERGE should reveal the Reset button');
  assert.match(script, /setResetVisible\(false\)/, 'running or resetting EMERGE should hide the Reset button');
  assert.match(script, /liveCount === 0 \|\| !changed/, 'naturally extinguished or static boards should stop and surface Reset');
});

test('uses one non-blocking canvas across the whole viewport', () => {
  assert.match(css, /#gol-canvas\s*\{[\s\S]*?position:\s*fixed/);
  assert.match(css, /#gol-canvas\s*\{[\s\S]*?pointer-events:\s*none/);
  assert.match(css, /#gol-canvas\s*\{[\s\S]*?opacity:\s*0\.[3-6]/);
  assert.equal((script.match(/document\.createElement\('canvas'\)/g) ?? []).length, 1);
  assert.match(script, /document\.body\.appendChild\(canvas\)/);
});

test('keeps the EMERGE, click, and dwell interactions', () => {
  assert.match(script, /startInvitation = 'EMERGE'/);
  assert.match(script, /this\.control\.addEventListener\('click', \(\) => this\.toggle\(\)\)/);
  assert.match(script, /document\.addEventListener\('click'/);
  assert.match(script, /this\.spawnAtClientPoint\(event\.clientX, event\.clientY\)/);
  assert.match(script, /document\.addEventListener\('pointermove'/);
  assert.match(script, /this\.spawnRandom\(x, y, CONFIG\.dwellRadius\)/);
});

test('keeps the portrait independent and respects reduced motion', () => {
  const portraitFunction = home.match(/function toggleProfileImage\(\) \{[\s\S]*?\n    \}/)?.[0] ?? '';
  assert.doesNotMatch(portraitFunction, /gameOfLife|gol-control/);
  assert.match(script, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*#gol-canvas/);
});

test('creates fresh, bounded, curated initial conditions from the supplied randomness', () => {
  const createInitialSeeds = initialSeedGenerator();
  const patterns = ['glider', 'acorn', 'pulsar'];
  const low = createInitialSeeds(100, 60, patterns, () => 0.1);
  const high = createInitialSeeds(100, 60, patterns, () => 0.9);

  assert.notDeepEqual(low, high);
  assert.ok(low.length >= 3 && low.length <= 6);
  assert.ok(high.length >= 3 && high.length <= 6);

  for (const seed of [...low, ...high]) {
    assert.ok(seed.x >= 0 && seed.x < 100);
    assert.ok(seed.y >= 0 && seed.y < 60);
    assert.ok(patterns.includes(seed.patternName));
    assert.ok(Number.isInteger(seed.rotation) && seed.rotation >= 0 && seed.rotation < 4);
  }
});

test('randomized initial conditions are created once on activation, not on resume', () => {
  const spawnInitialPatterns = script.match(/spawnInitialPatterns\(\) \{[\s\S]*?\n    \}/)?.[0] ?? '';
  const start = script.match(/start\(\) \{[\s\S]*?\n    \}/)?.[0] ?? '';
  const resume = script.match(/resume\(\) \{[\s\S]*?\n    \}/)?.[0] ?? '';

  assert.match(spawnInitialPatterns, /createInitialSeeds/);
  assert.match(start, /this\.spawnInitialPatterns\(\)/);
  assert.doesNotMatch(resume, /spawnInitialPatterns|createInitialSeeds/);
});
