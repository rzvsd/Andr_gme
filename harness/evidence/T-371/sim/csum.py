import json,sys,collections
d=collections.defaultdict(list)
for f in sys.argv[1:]:
  for l in open(f):
    r=json.loads(l); d[(r['island'],r['when'],r['ease'],r['count'],r['power'],r['hp'],r['playerPower'])].append(r)
print("(island, upgrades, ease, champions, power, hearts, player skill): wins")
for k,v in sorted(d.items()): print(k, sum(r['won'] for r in v),'/',len(v), ' rounds won avg', round(sum(r['score'][0] for r in v)/len(v),2))
