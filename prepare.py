import csv,json,subprocess,glob
openings={}
for f in sorted(glob.glob('../*.tsv')):
 for eco,name,pgn in list(csv.reader(open(f),delimiter='\t'))[1:]:
  openings[' '.join(x for x in pgn.split() if not x.endswith('.'))]=[eco,name]
json.dump(openings,open('public/book.json','w'),ensure_ascii=False)
p=subprocess.Popen(['zstdcat',*glob.glob('../*.zst')],stdout=subprocess.PIPE,text=True)
r=csv.reader(p.stdout);next(r)
pool={}
for i,(id,fen,moves,elo,dev,pop,plays,themes,*_) in enumerate(r):
 if i>500000: break
 group=int(elo)//100
 batch=pool.setdefault(group,[])
 if 3<=group<=29 and len(batch)<350 and int(pop)>=85 and int(plays)>25:
  batch.append([fen,moves,int(elo),themes,id])
p.terminate()
print({i:len(a) for i,a in pool.items()})
json.dump(sum(pool.values(),[]),open('public/puzzles.json','w'))
