import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, html } from './support/app.mjs';

// Keep the drawing commands from the most recent repaint on each surface.
function observeMap() {
  const traces = new Map();
  const app = setup(false, canvas => {
    if (traces.has(canvas)) return traces.get(canvas);
    const trace = {
      fills: [], strokes: [], lines: [],
      beginPath() { this.path = []; },
      moveTo(x, y) { this.point = [x, y]; },
      lineTo(x, y) { this.path.push([...this.point, x, y]); },
      stroke() { this.lines.push([this.strokeStyle, this.lineWidth, this.path]); },
      fillRect(...rect) { this.fills.push([this.fillStyle, ...rect]); },
      strokeRect(...rect) { this.strokes.push([this.strokeStyle, this.lineWidth, ...rect]); },
      drawImage(source, x, y) {
        this.background = source;
        this.origin = [x, y];
        this.fills = [];
        this.strokes = [];
      }
    };
    traces.set(canvas, trace);
    return trace;
  });
  const base = app.run('base');
  return {app, base, traces, screen: traces.get(app.grid)};
}

test('white 64 × 32 map has stronger guides at every eighth column and fourth row', () => {
  const {app, base, screen, traces} = observeMap();
  assert.ok(html.includes('<canvas id="grid" width="1536" height="768"'));
  assert.equal(base.width, 1536);
  assert.equal(base.height, 768);
  assert.equal(screen.background, base);
  assert.deepEqual(screen.fills, []);
  assert.deepEqual(app.cells(), []);
  assert.equal(app.el('downloadMap').disabled, true);
  const background = traces.get(base);
  assert.deepEqual(background.fills, [['#ffffff', 0, 0, 1536, 768]]);
  const lattice = (dx, dy) => [
    ...Array.from({ length: 1536 / dx + 1 }, (_, i) => [dx * i, 0, dx * i, 768]),
    ...Array.from({ length: 768 / dy + 1 }, (_, i) => [0, dy * i, 1536, dy * i])
  ];
  assert.deepEqual(background.lines, [
    ['#e0e5ed', 2, lattice(24, 24)],
    ['#a5b3c5', 2, lattice(192, 96)]
  ]);
});

test('screen and PNG share the grid, all three red frames and the blue cells', async () => {
  const {app, base, traces, screen} = observeMap();
  const sample = [0, 7, 8, 63, 64, 256, 396, 792, 1305, 1702, 2047];
  for (const cell of sample) app.draw(cell);
  await app.ready();
  assert.deepEqual(app.cells(), sample);
  app.el('downloadMap').onclick();
  assert.deepEqual(app.exports, ['PatternSeed-map.png']);
  const exported = [...traces.keys()].filter(canvas => canvas !== base && canvas !== app.grid);
  assert.equal(exported.length, 1);
  assert.deepEqual([exported[0].width, exported[0].height], [1536, 768]);
  for (const trace of [screen, traces.get(exported[0])]) {
    assert.equal(trace.background, base);
    assert.deepEqual(trace.origin, [0, 0]);
    assert.deepEqual(trace.strokes, [
      ['#c04b4b', 3, 1, 1, 1534, 766],
      ['#c04b4b', 3, 288, 144, 960, 480],
      ['#c04b4b', 3, 576, 288, 384, 192]
    ]);
    assert.deepEqual(trace.fills, sample.map(i => [
      '#245bd8', (i % 64) * 24 + 1, Math.floor(i / 64) * 24 + 1, 23, 23
    ]));
  }
});

test('all 2048 cell centres keep their indices at phone, desktop and zoomed sizes', () => {
  const app = setup();
  const hit = app.run('cellAt');
  for (const width of [343, 827.5, 1536, 343 * 8]) {
    const rect = {left: -23.5, top: 71, width, height: width / 2};
    app.grid.getBoundingClientRect = () => rect;
    const at = (col, row) => hit({
      clientX: rect.left + col * width / 64,
      clientY: rect.top + row * rect.height / 32
    });
    for (let i = 0; i < 2048; i++) {
      assert.equal(at(i % 64 + 0.5, Math.floor(i / 64) + 0.5), i);
    }
    assert.equal(at(8, 4), 264);
    assert.equal(at(64, 0), -1);
    assert.equal(at(0, 32), -1);
  }
});
