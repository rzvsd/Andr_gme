# python3 sum.py files... : win rate per file, per island, per kind
import json, sys, collections
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
def rate(rs): return f"{sum(r['won'] for r in rs)}/{len(rs)} = {sum(r['won'] for r in rs)/max(1,len(rs)):.0%}"
isl = collections.defaultdict(list); kind = collections.defaultdict(list)
for r in rows: isl[(r['n']-1)//10 + 1].append(r); kind[r['kind']].append(r)
print("all", rate(rows), "timeouts", sum(r['timeouts'] for r in rows))
for k in sorted(isl): print(f"  island {k}:", rate(isl[k]))
for k in sorted(kind): print(f"  {k}:", rate(kind[k]))
