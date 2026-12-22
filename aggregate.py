"""Generate anonymous U.S. role summaries from a local copy of the CSV in README.md."""
import csv
import hashlib
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

STATES = set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split())
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != '37b527b4d50cf7b057cabdc8cc1de3aa85da939d76c2f880ada8a50a86cb7bb9':
    raise ValueError('Unexpected input. Check the source and schema before updating.')
roles = defaultdict(list)
bands = defaultdict(lambda: [[] for _ in range(5)])
with source.open(encoding='utf-8') as f:
    for row in csv.DictReader(f):
        if row['location'].split(', ')[-1] not in STATES:
            continue
        role = row['title']
        tc = int(row['totalyearlycompensation'])
        years = float(row['yearsofexperience'])
        roles[role].append(tc)
        bands[role][sum(years >= cutoff for cutoff in (4, 7, 11, 14))].append(tc)


def quantiles(values, ranks):
    ordered = sorted(values)
    return [ordered[math.ceil(len(values)*p/100)-1] for p in ranks]


summary = {r: {'n':len(v), 'pay':quantiles(v,range(1,100)),
               'experience': [quantiles(b,[25,50,75]) if len(b)>=30 else None for b in bands[r]]}
           for r,v in sorted(roles.items())}
assert sum(len(v) for v in roles.values()) == 52838
Path('roles.js').write_text('const roles = ' + json.dumps(summary, separators=(',', ':')) + ';\n')
