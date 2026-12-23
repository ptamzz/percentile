"use strict";
const $ = (id) => document.getElementById(id);
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const short = (n) =>
  n >= 1e6
    ? `$${+(n / 1e6).toFixed(2)}M`
    : n >= 1000
      ? `$${+(n / 1000).toFixed(1)}k`
      : usd(n);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const swe = "Software Engineer";
const job = $("job"),
  region = $("region"),
  sample = $("sample"),
  amount = $("amount");
const national = "All U.S.";
const group = (role = job.value, place = region.value) =>
  place === national ? roles[role] : roles[role].regions[place];
const key = () => `${job.value}|${region.value}`;
let moreMarkets = false;
const customData = new Map();
let active = "model",
  expanded = false;
const current = () =>
  active === "model"
    ? Pay.curve
    : active === "history"
      ? group().pay
      : customData.get(key());
const clear = () => {
  $("invalid").textContent = "";
};
const setMoney = (n) => {
  amount.value = usd(n).slice(1);
};
for (const title of Object.keys(roles)) job.add(new Option(title, title));
function locations(preferred) {
  const places = Object.keys(roles[job.value].regions);
  region.replaceChildren(
    ...[national, ...places].map((name) => new Option(name, name)),
  );
  region.value = places.includes(preferred) ? preferred : national;
  moreMarkets = false;
}
function options(preferModel = false) {
  sample.replaceChildren();
  const canModel = job.value === swe && region.value === national;
  if (canModel) sample.add(new Option("2026 · Big Tech, 7–10 yrs", "model"));
  sample.add(new Option("2017–2021 · All levels", "history"));
  sample.add(new Option("Your own cutoffs…", "custom"));
  active = canModel && preferModel ? "model" : "history";
  sample.value = active;
}
region.onchange = () => {
  options();
  render();
};
function reset() {
  job.value = swe;
  locations(national);
  options(true);
  setMoney(450000);
  $("raise").value = 10;
  expanded = false;
  lastJob = "";
  customData.clear();
  render();
}
function edit() {
  clear();
  const pay = customData.get(key()) || current();
  $("customText").textContent =
    `${job.value} · ${region.value} · ${customData.has(key()) ? "Your previous cutoffs" : "Starting values: " + sample.options[Array.from(sample.options).findIndex((x) => x.value === active)].text}.`;
  $("fields").innerHTML = Pay.marks
    .map(
      (p) =>
        `<label>P${p} ${p === 50 ? "· Median" : p >= 90 ? "· Top " + (100 - p) + "%" : ""}<input required type="text" inputmode="numeric" autocomplete="off" value="${pay[p - 1] ?? ""}"></label>`,
    )
    .join("");
  $("edit").showModal();
}
$("bench").onsubmit = (e) => {
  e.preventDefault();
  try {
    const pay = Pay.custom(
      [...$("fields").querySelectorAll("input")].map((el) =>
        Pay.parse(el.value),
      ),
    );
    customData.set(key(), pay);
  } catch (err) {
    $("invalid").textContent = err.message;
    return;
  }
  active = sample.value = "custom";
  $("edit").close();
  render();
};
$("edit").onclose = () => {
  sample.value = active;
};
$("cancel").onclick = () => $("edit").close();
$("custom").onclick = edit;
$("about").onclick = () => $("method").showModal();
$("theme").onclick = () => {
  const html = document.documentElement;
  html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
};
document.documentElement.dataset.theme = matchMedia(
  "(prefers-color-scheme:dark)",
).matches
  ? "dark"
  : "light";
$("reset").onclick = reset;
job.onchange = () => {
  locations(region.value);
  options(region.value === national);
  render();
};
sample.onchange = () => {
  if (sample.value === "custom") {
    edit();
    return;
  }
  active = sample.value;
  render();
};
amount.oninput = () => render();
amount.onblur = () => {
  const tc = Pay.parse(amount.value);
  if (Number.isFinite(tc)) setMoney(tc);
};
amount.onkeydown = (e) => {
  if (e.key === "Enter") amount.blur();
};
$("scrub").oninput = () => {
  setMoney(current()[+$("scrub").value - 1]);
  render(true);
};
$("raise").oninput = () => scenario(current(), Pay.parse(amount.value));
$("expand").onclick = () => {
  expanded = !expanded;
  historical();
};

// One vertical bar per percentile. Heights use a common, zero-based dollar scale.
function draw(pay, tc, p, scrubbing) {
  const graph = $("curve"),
    w = graph.clientWidth,
    h = graph.clientHeight;
  const limited = pay[0] === null;
  $("scrub").min = limited ? 10 : 1;
  $("scrub").max = limited ? 90 : 99;
  const axis = document.querySelector(".axis");
  axis.firstElementChild.textContent = limited ? "10th" : "1st";
  axis.lastElementChild.textContent = limited ? "90th" : "99th";
  if (limited)
    [axis.children[1].textContent, axis.children[3].textContent] = [
      "30th",
      "70th",
    ];
  else
    [axis.children[1].textContent, axis.children[3].textContent] = [
      "25th",
      "75th",
    ];
  const values = limited ? pay.slice(9, 90) : pay;
  const step = w / values.length,
    index = clamp(Math.floor(p) - Number($("scrub").min), 0, values.length - 1);
  const x = (index + 0.5) * step;
  const y = (v) => h - ((h - 54) * v) / values.at(-1);
  const tag = `You · ${short(tc)}`,
    tw = tag.length * 7.6 + 24,
    left = clamp(x - tw / 2, 0, w - tw);
  const top = clamp(y(values[index]) - 55, 0, h - 76);
  const parts = values.map(
    (v, i) =>
      `<rect x="${(i + 0.5) * step - step * 0.37}" y="${y(v)}" width="${step * 0.74}" height="${h - y(v)}" rx="${Math.min(3, step * 0.34)}" fill="var(--${i === index ? "ink" : v <= tc ? "accent" : "pale"})"/>`,
  );
  parts.push(
    `<path d="M${x} ${top + 28}V${y(values[index])}" stroke="var(--ink)" stroke-width="1.5"/><rect x="${left}" y="${top}" width="${tw}" height="29" rx="7" fill="var(--ink)"/><text x="${left + tw / 2}" y="${top + 19}" fill="var(--bg)" text-anchor="middle">${tag}</text>`,
  );
  graph.innerHTML = parts.join("");
  if (!scrubbing) $("scrub").value = index + Number($("scrub").min);
  $("scrub").setAttribute(
    "aria-valuetext",
    `${Pay.fmt(p, pay).ordinal}, ${usd(tc)}`,
  );
}
function facts(pay, tc, p) {
  const med = pay[49],
    delta = tc - med;
  $("rank").textContent = Pay.fmt(p, pay).top;
  $("ordinal").textContent = Pay.fmt(p, pay).ordinal;
  $("difference").textContent = delta
    ? `${usd(Math.abs(delta))} ${delta > 0 ? "above" : "below"} the ${usd(med)} median`
    : "Right at the median";
  const count = Math.floor(p);
  $("peersText").textContent =
    pay[0] === null && p < 10
      ? "Fewer than 10 would earn this much or less."
      : pay[0] === null && p >= 90
        ? "At least 90 would earn this much or less."
        : count === 99
          ? "At least 99 would earn this much or less."
          : count === 0
            ? "Fewer than 1 would earn this much or less."
            : `About ${count} would earn this much or less.`;
  $("dots").innerHTML = Array.from(
    { length: 100 },
    (_, i) => `<i class="${i < count ? "on" : ""}"></i>`,
  ).join("");
  $("goalText").textContent =
    active === "model"
      ? "Top 5% is reported. Top 10% and 1% are modeled."
      : pay[0] === null
        ? "Smaller sample: only the top 10% cutoff is available."
        : "How much more you’d need each year.";
  $("milestones").innerHTML = [90, 95, 99]
    .filter((m) => pay[m - 1] !== null)
    .map((m) => {
      const value = pay[m - 1];
      return `<div class="goalTitle"><b>Top ${100 - m}%</b><span>${usd(value)}</span><span>${tc >= value ? "Reached" : usd(value - tc) + " to go"}</span></div><div class="bar"><i style="width:${Math.min(tc / value, 1) * 100}%"></i></div>`;
    })
    .join("");
  const toPos = (v) => (100 * v) / Math.max(pay[89], tc);
  $("rangeText").textContent =
    `${usd(pay[24])} to ${usd(pay[74])}. Your pay is ${tc < pay[24] ? "below" : tc > pay[74] ? "above" : "within"} this range.`;
  $("range").innerHTML =
    `<i style="left:${toPos(pay[24])}%;width:${toPos(pay[74]) - toPos(pay[24])}%"></i><b style="left:${toPos(med)}%"></b><em style="left:${toPos(tc)}%"></em>`;
  $("quartiles").innerHTML = [
    ["25th", pay[24]],
    ["Median", med],
    ["75th", pay[74]],
    ["You", tc],
  ]
    .map(([title, v]) => `<div><small>${title}</small>${short(v)}</div>`)
    .join("");
}
function scenario(pay, tc) {
  const change = +$("raise").value;
  const after = (n) => Math.round(tc * (1 + n / 100));
  const estimate = (n) => Pay.rank(pay, after(n));
  $("change").textContent = (change > 0 ? "+" : "") + change + "%";
  $("scenario").textContent = `${usd(after(change))} a year`;
  $("sText").textContent =
    `${Pay.fmt(estimate(change), pay).top} at this pay, compared with ${Pay.fmt(estimate(0), pay).top.toLowerCase()} now.`;
  const svg = $("slope"),
    w = svg.clientWidth,
    h = svg.clientHeight;
  const X = (n) => 40 + ((w - 64) * (n + 30)) / 80,
    Y = (p) =>
      18 + (h - 48) * (1 - (pay[0] === null ? Math.max(10, p) : p) / 100);
  const path = Array.from(
    { length: 81 },
    (_, i) => `${i ? "L" : "M"}${X(i - 30)} ${Y(estimate(i - 30))}`,
  ).join("");
  const x = X(change),
    y = Y(estimate(change));
  svg.innerHTML =
    (pay[0] === null ? [10, 25, 50, 75, 90] : [0, 25, 50, 75, 100])
      .map(
        (p) =>
          `<path d="M40 ${Y(p)}H${w - 20}" stroke="var(--pale)"/><text x="32" text-anchor="end" y="${Y(p) + 4}" fill="var(--soft)">P${p}</text>`,
      )
      .join("") +
    [-30, 0, 25, 50]
      .map(
        (n) =>
          `<text x="${X(n)}" y="${h - 6}" text-anchor="middle" fill="var(--soft)">${n === 0 ? "Now" : (n > 0 ? "+" : "") + n + "%"}</text>`,
      )
      .join("") +
    `<path d="${path} L${X(50)} ${Y(0)}H40Z" fill="var(--accent)" opacity=".09"/><path d="${path}" stroke="var(--accent)" stroke-width="3" fill="none"/><circle cx="${X(0)}" cy="${Y(estimate(0))}" r="4" fill="var(--accent)"/><path d="M${x} ${y}V${Y(0)}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle cx="${x}" cy="${y}" r="7" fill="var(--ink)" stroke="var(--wash)" stroke-width="3"/>`;
}
// Every row uses the same role, time period and experience scope, even when
// the main chart is showing the 2026 national model or a custom benchmark.
function markets(tc) {
  const places = [national, ...Object.keys(roles[job.value].regions)];
  const list = $("marketRows");
  const visible = moreMarkets
    ? places
    : places.filter((place, i) => i < 5 || place === region.value);
  $("marketNote").textContent =
    `${usd(tc)} as a ${job.value} · All experience levels. The center line marks the median.`;
  $("allMarkets").hidden = places.length <= 5;
  $("allMarkets").textContent = moreMarkets
    ? "Show fewer"
    : `Show all ${places.length - 1} markets`;
  $("allMarkets").setAttribute("aria-expanded", String(moreMarkets));
  // Preserve focus when choosing a row or updating the salary.
  const cacheKey = JSON.stringify([job.value, visible]);
  if (list.dataset.key !== cacheKey) {
    list.replaceChildren(
      ...visible.map((place) => {
        const { n, pay } = group(job.value, place);
        const row = document.createElement("button");
        row.className = "marketRow";
        row.innerHTML = `<span>${place} <small>${n.toLocaleString("en-US")}</small></span><span class="meter" aria-hidden="true"><i></i></span><span class="bracket"></span><span>${short(pay[49])}</span>`;
        row.onclick = () => {
          region.value = place;
          region.onchange();
        };
        return row;
      }),
    );
    list.dataset.key = cacheKey;
  }
  visible.forEach((place, i) => {
    const row = list.children[i],
      { pay, n } = group(job.value, place);
    const p = Pay.rank(pay, tc),
      result = Pay.fmt(p, pay);
    const lo = pay[0] === null ? 10 : 1;
    const mark = row.querySelector("i");
    mark.style.width = `${Math.max(lo, Math.floor(p))}%`;
    mark.classList.toggle("limited", p < lo || p >= 100 - lo);
    row.querySelector(".bracket").textContent = result.top;
    row.setAttribute(
      "aria-label",
      `${place}, ${n} submissions, ${result.ordinal}, ${result.top}, median ${usd(pay[49])}. Use historical benchmark.`,
    );
    row.setAttribute(
      "aria-pressed",
      String(active === "history" && place === region.value),
    );
  });
}
$("allMarkets").onclick = () => {
  moreMarkets = !moreMarkets;
  markets(Pay.parse(amount.value));
};
function historical() {
  const rows = Object.keys(roles)
    .map((r) => [r, group(r)])
    .filter(([, v]) => v)
    .sort((a, b) => b[1].pay[49] - a[1].pay[49]);
  $("historyLabel").textContent =
    `Historical data · ${region.value} · 2017–2021`;
  $("historyNote").textContent =
    `${rows.reduce((n, [, v]) => n + v.n, 0).toLocaleString("en-US")} submissions across ${rows.length} ${rows.length === 1 ? "job type" : "job types"} with at least 30 entries each. These figures are historical, not current market rates.`;
  $("expand").hidden = rows.length <= 5;
  const max = rows[0][1].pay[49];
  const visible = expanded
    ? rows
    : rows.filter(([r], i) => i < 5 || r === job.value);
  $("jobs").innerHTML = visible
    .map(
      ([r, v]) =>
        `<div class="jobRow ${job.value === r ? "active" : ""}"><span>${r}</span><i style="width:${(100 * v.pay[49]) / max}%"></i><span>${short(v.pay[49])}</span></div>`,
    )
    .join("");
  $("expand").textContent = expanded
    ? "Show fewer"
    : `Show all ${rows.length} roles`;
  $("expand").setAttribute("aria-expanded", String(expanded));
  $("expText").textContent =
    `${job.value} · ${group().n.toLocaleString("en-US")} submissions`;
  const groups = group().experience,
    top = Math.max(...groups.filter(Boolean).map((v) => v[2]));
  document.querySelector(".legend").hidden = !Number.isFinite(top);
  if (!Number.isFinite(top)) {
    $("experience").textContent =
      "No experience band has 30 submissions in this market.";
    return;
  }
  $("experience").innerHTML = groups
    .map((v, i) => {
      const label = ["0–3", "4–6", "7–10", "11–13", "14+"][i] + " yrs";
      if (!v)
        return `<div class="xp"><span>${label}</span><small>Under 30 entries</small></div>`;
      const [lo, center, hi] = v;
      return `<div class="xp"><span>${label}</span><div class="xpLine" role="img" title="${usd(lo)} to ${usd(hi)}" aria-label="Middle half: ${usd(lo)} to ${usd(hi)}"><i style="left:${(100 * lo) / top}%;width:${(100 * (hi - lo)) / top}%"></i><b style="left:${(100 * center) / top}%"></b></div><span>${short(center)}</span></div>`;
    })
    .join("");
}
let lastJob = "";
function render(scrubbing = false) {
  const tc = Pay.parse(amount.value),
    valid = Number.isFinite(tc);
  $("error").hidden = valid;
  $("output").hidden = !valid;
  amount.setAttribute("aria-invalid", String(!valid));
  $("error").textContent = valid
    ? ""
    : "Enter annual pay from $1 to $1 billion, for example 185,000 or 185k.";
  $("custom").hidden = active !== "custom";
  $("cohort").textContent =
    active === "model"
      ? "U.S. software engineers · Model based on two 2026 benchmarks"
      : active === "history"
        ? `${region.value} · ${group().n.toLocaleString("en-US")} submissions, 2017–2021${group().n < 100 ? " · Limited to P10–P90" : group().n < 500 ? " · Small sample near the extremes" : ""}`
        : `${job.value} · ${region.value} · Your own benchmarks`;
  if (!valid) return;
  const pay = current(),
    p = Pay.rank(pay, tc);
  draw(pay, tc, p, scrubbing);
  facts(pay, tc, p);
  scenario(pay, tc);
  markets(tc);
  if (lastJob !== key()) {
    historical();
    lastJob = key();
  }
}
reset();
new ResizeObserver(() => {
  if (!$("output").hidden) render();
}).observe($("plot"));
