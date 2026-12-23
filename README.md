# Percentile

[Try the calculator](https://ptamzz.github.io/percentile/) · A browser-only U.S. compensation explorer. Enter annual pre-tax base pay plus the stock vesting this year, bonuses and commissions. Try `450000`, `$450,000`, `450k` or `1.25m`.

The eight views show the pay curve, rank out of 100, gaps to top pay brackets, a same-pay regional comparison, the middle half, a pay-change scenario, median pay by role and ranges by experience. No account, analytics, external fonts, salary uploads or client-side persistence. GitHub Pages serves static files.

## How to read the benchmarks

* **2026 estimate** applies only to U.S. software engineers with 7–10 years of experience at six Big Tech companies. The [Levels.fyi 2026 report](https://www.levels.fyi/2026) gives P50 = $328,000 and P95 = $687,400 for this cohort. A log-logistic CDF `1 / (1 + (328000 / pay)^k)` with `k = ln(19) / ln(687400 / 328000)` fits those points. Other ranks are estimates, not published cutoffs. In particular, the top 1% is highly sensitive to the assumed tail. The model is not used for other roles.
* **Historical U.S. sample** covers 15 roles across all levels. [Levels.fyi historical submissions, archived CSV](https://github.com/szaidman22/levels.fyi-compensation-bias/blob/b5fb9543cde7721b3aeb14acf068df78d16eb68d/levels.csv) from 2017–2021. These are nominal dollars, not 2026 estimates. `aggregate.py` keeps locations ending in a U.S. state abbreviation or DC and calculates nearest-rank cutoffs for P1–P99. Only aggregate summaries ship. Experience quartiles are shown for groups of 30 or more. The last two charts always use historical data, independently of the selected benchmark.
* **Location** starts at All U.S. There are 132 role/market combinations across 39 markets with at least 30 entries per combination. We use the dataset’s `dmaid` for broader markets rather than strict city limits. Missing codes contribute only to U.S. results. Selecting a region uses historical data; role and experience charts filter by region too. The same-pay comparison always uses historical data at all levels, not custom inputs or the national Big Tech model. No cost-of-living adjustments. For 30–99 submissions we interpolate between P10, P25, P50, P75 and P90 and display no finer estimates outside this range. Striped ends on the comparison bars indicate a rank at the reporting limit. For 100+ submissions, P1–P99 are available but extreme cutoffs may reflect only a few reports.
* **Your own cutoffs** accepts eight pay amounts for a selected job and location. For example, use the pay curve for that role in the report. Custom and historical curves use linear interpolation, with the highest matching percentile for ties. Results report completed percentile bands and stop at the bottom and top 1%.

Self-reported compensation is not a representative sample of the labor market. Differences between experience groups do not track individual career progression. Not affiliated with Levels.fyi.

## Development

Open `index.html` in a browser, or run `python3 -m http.server 8000 --bind 127.0.0.1` here. No build step. Test with `node --test model.test.js`. To rebuild `roles.js`, run `python3 aggregate.py /path/to/levels.csv` with the linked snapshot outside the repository. The script checks the input checksum.

The site uses the locally hosted Latin variable subset of DM Sans from Fontsource, under the [SIL Open Font License](fonts/LICENSE).
