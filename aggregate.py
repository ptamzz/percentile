"""Generate aggregate U.S. and regional summaries from the CSV in README.md."""
import csv
import hashlib
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

STATES = set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split())
# The source's market IDs include nearby cities, not just the city proper.
MARKETS = {
    807: 'Bay Area', 501: 'New York City', 819: 'Seattle', 635: 'Austin',
    506: 'Boston', 803: 'Los Angeles', 511: 'Washington DC', 602: 'Chicago',
    825: 'San Diego', 623: 'Dallas–Fort Worth', 820: 'Portland', 524: 'Atlanta',
    751: 'Denver', 753: 'Phoenix', 504: 'Philadelphia', 560: 'Raleigh–Durham',
    613: 'Minneapolis–St. Paul', 618: 'Houston', 770: 'Salt Lake City',
    508: 'Pittsburgh', 505: 'Detroit', 517: 'Charlotte', 862: 'Sacramento',
    616: 'Kansas City', 556: 'Richmond', 669: 'Madison', 528: 'Miami',
    535: 'Columbus', 670: 'Northwest Arkansas', 534: 'Orlando',
    512: 'Baltimore', 609: 'St. Louis', 527: 'Indianapolis', 641: 'San Antonio',
    659: 'Nashville', 515: 'Cincinnati', 539: 'Tampa', 855: 'Santa Barbara',
    533: 'Hartford',
}


def quantiles(values, ranks):
    ordered = sorted(values)
    return [ordered[math.ceil(len(values) * p / 100) - 1] for p in ranks]


def summarize(rows):
    bands = [[] for _ in range(5)]
    for tc, years in rows:
        bands[sum(years >= cutoff for cutoff in (4, 7, 11, 14))].append(tc)
    amounts = [tc for tc, _ in rows]
    if len(rows) < 100:
        # Only release five summary statistics in smaller markets. No min/max.
        marks = [10, 25, 50, 75, 90]
        values = quantiles(amounts, marks)
        pay = [None] * 99
        for i, (a, b) in enumerate(zip(marks, marks[1:])):
            for p in range(a, b + 1):
                pay[p-1] = round(values[i] + (values[i+1] - values[i]) * (p-a) / (b-a))
    else:
        pay = quantiles(amounts, range(1, 100))
    return {'n': len(rows), 'pay': pay,
            'experience': [quantiles(b, [25, 50, 75]) if len(b) >= 30 else None for b in bands]}


source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != '37b527b4d50cf7b057cabdc8cc1de3aa85da939d76c2f880ada8a50a86cb7bb9':
    raise ValueError('Unexpected input. Check the source and schema before updating.')
roles = defaultdict(list)
regions = defaultdict(list)
with source.open(encoding='utf-8') as f:
    for row in csv.DictReader(f):
        if row['location'].split(', ')[-1] not in STATES:
            continue
        role = row['title']
        pair = int(row['totalyearlycompensation']), float(row['yearsofexperience'])
        roles[role].append(pair)
        if row['dmaid'].isdigit() and int(row['dmaid']) > 0:
            regions[role, int(row['dmaid'])].append(pair)

assert sum(len(v) for v in roles.values()) == 52838
assert all(code in MARKETS for (_, code), v in regions.items() if len(v) >= 30)
summary = {}
for role, rows in sorted(roles.items()):
    summary[role] = summarize(rows)
    summary[role]['regions'] = {
        name: summarize(regions[role, code]) for code, name in MARKETS.items()
        if len(regions[role, code]) >= 30
    }
Path('roles.js').write_text('const roles = ' + json.dumps(summary, separators=(',', ':')) + ';\n')
