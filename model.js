"use strict";
const Pay = (() => {
  const marks = [1, 10, 25, 50, 75, 90, 95, 99];
  const median = 328000;
  const k = Math.log(19) / Math.log(687400 / median);
  const modeled = (p) => Math.round(median * (p / (100 - p)) ** (1 / k));
  const scale = Array.from({ length: 99 }, (_, i) => i + 1);
  const curve = scale.map(modeled);
  function interpolate(a, b, part) {
    return a + part * (b - a);
  }
  function custom(values) {
    if (
      values.length !== marks.length ||
      !values.every(
        (x, i) =>
          Number.isSafeInteger(x) &&
          x > 0 &&
          x <= 1e9 &&
          (!i || x > values[i - 1]),
      )
    ) {
      throw new Error(
        "Enter increasing whole-dollar amounts from $1 through $1 billion.",
      );
    }
    return scale.map((p) => {
      const i = marks.findIndex((m) => m >= p);
      if (p === marks[i]) return values[i];
      return Math.round(
        interpolate(
          values[i - 1],
          values[i],
          (p - marks[i - 1]) / (marks[i] - marks[i - 1]),
        ),
      );
    });
  }
  function rank(pay, x) {
    if (pay[0] === null) {
      if (x < pay[9]) return 0;
      if (x >= pay[89]) return 90;
    }
    if (x < pay[0]) return 0;
    const next = pay.findIndex((v) => v !== null && v > x);
    if (next < 0) return 99;
    if (pay === curve && pay[next - 1] !== x) {
      const exact = 100 / (1 + (median / x) ** k);
      return Math.max(next, Math.min(next + 1, exact));
    }
    return next + (x - pay[next - 1]) / (pay[next] - pay[next - 1]);
  }
  function fmt(p, pay = curve) {
    if (pay[0] === null) {
      if (p < 10)
        return { top: "Bottom 10%", ordinal: "Below the 10th percentile" };
      if (p >= 90)
        return { top: "Top 10%", ordinal: "90th percentile or higher" };
    }
    if (p < 1) return { top: "Bottom 1%", ordinal: "Below the 1st percentile" };
    const n = Math.floor(p);
    const suffix =
      n >= 11 && n <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
    return {
      top: `Top ${100 - n}%`,
      ordinal: `${n}${suffix} percentile${n === 99 ? " or higher" : ""}`,
    };
  }
  function parse(s) {
    const m = s
      .trim()
      .match(/^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,3}))?\s*([mk]?)$/i);
    if (!m) return NaN;
    const n =
      Number(m[1].replaceAll(",", "") + "." + (m[2] || "0")) *
      ({ k: 1000, m: 1000000 }[m[3].toLowerCase()] || 1);
    return n >= 1 && n <= 1e9 ? Math.round(n) : NaN;
  }
  return { marks, curve, custom, rank, fmt, parse };
})();
if (typeof module !== "undefined") module.exports = Pay;
