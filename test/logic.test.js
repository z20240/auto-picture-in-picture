const test = require("node:test");
const assert = require("node:assert");
const { shouldAutoPip, isBlocked, pickPrimaryVideo } = require("../src/logic.js");

const VP = { w: 1280, h: 720 };
const ok = { paused: false, ended: false, readyState: 4, muted: false, volume: 1, width: 800, height: 450 };

test("shouldAutoPip: qualifying video", () => {
  assert.equal(shouldAutoPip(ok, VP), true);
});
test("shouldAutoPip: paused -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, paused: true }, VP), false);
});
test("shouldAutoPip: ended -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, ended: true }, VP), false);
});
test("shouldAutoPip: not enough readyState -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, readyState: 1 }, VP), false);
});
test("shouldAutoPip: muted -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, muted: true }, VP), false);
});
test("shouldAutoPip: zero volume -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, volume: 0 }, VP), false);
});
test("shouldAutoPip: tiny video -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, width: 120, height: 80 }, VP), false);
});
test("shouldAutoPip: large-by-percent passes even if a dimension < 200", () => {
  // 1280x180 -> area 230400 == 25% of viewport area (1280*720=921600). height < 200
  // so absolute rule fails, but area ratio rule passes.
  assert.equal(shouldAutoPip({ ...ok, width: 1280, height: 180 }, VP), true);
});
test("shouldAutoPip: wide-but-small-area -> false", () => {
  // 350x180 -> area 63000 ~6.8% of viewport; height < 200 -> fails both rules
  assert.equal(shouldAutoPip({ ...ok, width: 350, height: 180 }, VP), false);
});
test("isBlocked: exact host", () => {
  assert.equal(isBlocked("example.com", ["example.com"]), true);
});
test("isBlocked: not listed", () => {
  assert.equal(isBlocked("youtube.com", ["example.com"]), false);
});
test("isBlocked: empty list", () => {
  assert.equal(isBlocked("youtube.com", []), false);
});
test("pickPrimaryVideo: largest by area", () => {
  const a = { width: 100, height: 100 };
  const b = { width: 800, height: 450 };
  assert.equal(pickPrimaryVideo([a, b]), b);
});
test("pickPrimaryVideo: empty -> null", () => {
  assert.equal(pickPrimaryVideo([]), null);
});
