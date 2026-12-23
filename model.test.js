const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const Pay = require("./model.js");
const roles = JSON.parse(
  fs
    .readFileSync(`${__dirname}/roles.js`, "utf8")
    .slice("const roles = ".length)
    .trim()
    .slice(0, -1),
);

test("2026 model reproduces the two published points and does not round up near cutoffs", () => {
  assert.equal(Pay.curve[49], 328000);
  assert.equal(Pay.curve[94], 687400);
  for (const [i, v] of Pay.curve.entries()) {
    assert.equal(Pay.rank(Pay.curve, v), i + 1);
    assert.ok(Pay.rank(Pay.curve, v - 1) < i + 1);
  }
  assert.equal(Pay.fmt(Pay.rank(Pay.curve, 1040766)).top, "Top 2%");
  assert.equal(Pay.fmt(Pay.rank(Pay.curve, 1040767)).top, "Top 1%");
  assert.equal(Pay.fmt(Pay.rank(Pay.curve, 1)).top, "Bottom 1%");
});
test("15 historical roles and 52,838 submissions with monotone ranks", () => {
  assert.equal(Object.keys(roles).length, 15);
  assert.equal(
    Object.values(roles).reduce((n, r) => n + r.n, 0),
    52838,
  );
  for (const { pay, experience } of Object.values(roles)) {
    assert.equal(pay.length, 99);
    assert.equal(experience.length, 5);
    pay.forEach((v, i) => {
      assert.ok(v > 0 && (!i || v >= pay[i - 1]));
      assert.equal(Pay.rank(pay, v), pay.lastIndexOf(v) + 1);
    });
  }
});
test("custom input validates cutoffs and interpolates linearly", () => {
  const values = Pay.marks.map((p) => 1000 * p);
  assert.equal(Pay.rank(Pay.custom(values), 75000), 75);
  assert.throws(() => Pay.custom(values.reverse()));
  assert.throws(() => Pay.custom([1, 2, 3]));
});
test("regional cutoffs and limited tails", () => {
  const names = new Set();
  let count = 0;
  for (const { regions, n } of Object.values(roles)) {
    assert.ok(Object.values(regions).reduce((sum, r) => sum + r.n, 0) <= n);
    for (const [market, row] of Object.entries(regions)) {
      names.add(market);
      count++;
      const { n, pay } = row;
      assert.ok(n >= 30);
      assert.equal(pay.length, 99);
      const min = n < 100 ? 10 : 1;
      assert.equal(pay.filter(Number.isFinite).length, 101 - 2 * min);
      assert.equal(Pay.fmt(Pay.rank(pay, 1), pay).top, `Bottom ${min}%`);
      assert.equal(Pay.fmt(Pay.rank(pay, 1e8), pay).top, `Top ${min}%`);
      for (let i = min - 1; i < 100 - min; i++) {
        assert.ok(pay[i] > 0);
        assert.equal(Pay.rank(pay, pay[i]), pay.lastIndexOf(pay[i]) + 1);
      }
    }
  }
  assert.equal(names.size, 39);
  assert.equal(count, 132);
  const design = roles["Product Designer"].regions;
  assert.deepEqual(
    ["Bay Area", "New York City", "Seattle", "Austin"].map((r) => [
      design[r].n,
      design[r].pay[49],
    ]),
    [
      [649, 232000],
      [124, 170000],
      [259, 200000],
      [46, 138000],
    ],
  );
});
test("dollar inputs", () => {
  for (const [s, v] of [
    ["$450,000", 450000],
    ["450K", 450000],
    ["1.25m", 1250000],
    ["123.45", 123],
  ])
    assert.equal(Pay.parse(s), v);
  for (const s of ["", "-2", "abc", "1,23", "0", "1e5", "2000m"])
    assert.ok(Number.isNaN(Pay.parse(s)));
});
