"""Build money-flow.html from an Emma bank export plus a private config.

Usage: python -I build.py <config.json> <out.html>
The config (see ../config.example.json) holds every personal rule, label and balance,
so this script and template.html carry no personal data.
"""
import json, re, sys, os
import pandas as pd

cfg_path, out_path = sys.argv[1], sys.argv[2]
C = json.load(open(cfg_path))
P = C['patterns']
HERE = os.path.dirname(os.path.abspath(__file__))

df = pd.read_excel(os.path.expanduser(C['export_xlsx']), sheet_name=C.get('sheet', 0))
df = df[(df.Currency == 'GBP') & ~df.Account.isin(C.get('exclude_accounts', []))].copy()
df['cp'] = (df.Counterparty.fillna('') + ' ' + df.Merchant.fillna('')).str.upper()
df['m'] = df.Date.astype(str).str[:7]

EXP = {'Housing & bills': ['Housing', 'Bills'], 'Food & drink': ['Groceries', 'Eating Out', 'Drinks', 'Coffee'],
       'Transport': ['Transport', 'Business Transport'], 'Shopping & subs': ['Shopping', 'Subscriptions', 'Software Subs'],
       'Health & fitness': ['Fitness', 'Personal Care', 'Dentist', 'Haircut', 'Tennis'],
       'Leisure & holidays': ['Entertainment', 'Holidays'], 'Payments to people': ['General']}
for k, cats in C.get('extra_categories', {}).items():
    EXP[k] = EXP.get(k, []) + cats
cat2 = {c: k for k, v in EXP.items() for c in v}
rx = lambda key: P.get(key) or r'(?!x)x'  # empty pattern matches nothing


def cls_(r):
    cp, c, a, d = r.cp, r.Category, r.Amount, str(r.Date)
    for o in C.get('overrides', []):  # payee-specific rules first
        if re.search(o['match'], cp) and a <= o.get('max_amount', 1e12) and d >= o.get('from', '') and d <= o.get('to', '9999') \
                and c == o.get('category', c):  # bucket null = leave out (e.g. a card repayment)
            if o.get('amount_multiple') and round(a % o['amount_multiple'], 2): continue  # e.g. cash in multiples of a lesson fee
            return o['bucket'], o.get('name')
    if re.search(rx('property'), cp): return 'Property'
    if re.search(rx('investments'), cp) or c in ('Investments', 'Crypto'): return 'Investments'
    if re.search(rx('card_repayment'), cp): return None
    if c in ('Excluded', 'Transfer'): return None
    if c in ('Income', 'Salary', 'Rental Income'):
        if re.search(rx('self'), cp): return None
        if c == 'Rental Income' or re.search(rx('rent'), cp): return 'Rent'
        if abs(a) >= C.get('oneoff_min', 20000) or re.search(rx('oneoff'), cp): return 'One-off income'
        return 'Pay & work'
    if c == 'General' and re.search(rx('self'), cp): return None
    return cat2.get(c, 'Other spending')


def cls(r):
    out = cls_(r)
    return out if isinstance(out, tuple) else (out, None)


df[['b', 'nm']] = df.apply(cls, axis=1, result_type='expand')
df = df[df.b.notna()]
df['co'] = df.Account.map(C.get('groups', {})).fillna(0).astype(int)  # 0 personal, 1 and 2 = own charts
g = df.groupby(['m', 'b', 'co']).Amount.sum().round(2).reset_index()
months = pd.period_range(C.get('first_month', df.m.min()), C['lastMonthData'], freq='M').astype(str).tolist()
_clean = lambda s: s.str.replace(r'\s+(BBP|BGC|FT|LONDON GB.*|GBR.*|GB\b.*)$', '', regex=True).str.strip().str.title().str[:40]
clean = lambda x: x.nm.where(x.nm.notna(), _clean(x.cp))  # override name wins
pp = df[df.b == 'Payments to people'].assign(n=clean)
pg = pp.groupby(['m', 'n', 'co']).Amount.sum().round(2).reset_index()
tx = df[df.co == 0].assign(n=clean, Date=lambda x: x.Date.astype(str).str[:10])
data = {'months': months, 'rows': g.values.tolist(), 'people': pg.values.tolist(),
        'tx': tx[['Date', 'n', 'b', 'Amount']].round(2).values.tolist()}

page = C['page']
js = {'gap': page['gap'], 'payGap': page.get('payGap'), 'lastMonth': page['lastMonth'],
      'defaultFrom': page['defaultFrom'], 'balances': C['balances']}
t = open(os.path.join(HERE, 'template.html')).read()
for k, v in page['text'].items():
    t = t.replace('{{' + k + '}}', v)
left = re.findall(r'\{\{\w+\}\}', t)
assert not left, f'config page.text is missing: {sorted(set(left))}'
t = t.replace('__CFG__', json.dumps(js)).replace('__DATA__', json.dumps(data))
open(os.path.expanduser(out_path), 'w').write(t)
print(f'wrote {out_path}: {len(df)} rows, {len(months)} months, balances total £{sum(v for _, v in C["balances"]):,.2f}')
