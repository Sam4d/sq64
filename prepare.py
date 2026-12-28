"""Build small, independently playable packs from a local Lichess CC0 dump."""
import csv
import glob
import json
from pathlib import Path
import subprocess
import sys

books = sorted(glob.glob('../*.tsv'))
if books:
    openings = {}
    for name in books:
        with open(name) as src:
            rows = csv.reader(src, delimiter='\t')
            next(rows)
            for eco, title, pgn in rows:
                openings[' '.join(x for x in pgn.split() if not x.endswith('.'))] = [eco, title]
    Path('public/book.json').write_text(json.dumps(openings, ensure_ascii=False))

def shard(key):
    # Keep in sync with puzzleBank.js so historic review IDs and links resolve.
    n = 0
    for c in key:
        n = (n*31 + ord(c)) % 32
    return n

dest = Path('public/puzzles')
dest.mkdir(exist_ok=True)
batches = [[] for _ in range(32)]
seen = set()
def add(row):
    if row[4] not in seen:
        batches[shard(row[4])].append(row)
        seen.add(row[4])

# Reconstruct the first release's 350 per rating band to preserve every ID.
legacy = [0]*30
counts = [0]*30
with subprocess.Popen(['zstdcat',sys.argv[1]],stdout=subprocess.PIPE,text=True) as process:
    rows = csv.reader(process.stdout)
    next(rows)
    for i,(key,fen,moves,elo,dev,pop,plays,tags,*_) in enumerate(rows):
        if i>=2000000: break
        band = int(elo)//100
        if not (3<=band<=29 and int(pop)>=85 and int(plays)>25):continue
        row = [fen,moves,int(elo),tags,key]
        if i<=500000 and legacy[band]<350:
            add(row)
            legacy[band]+=1
            counts[band]+=1
        elif counts[band]<2400 and int(dev)<=100 and int(plays)>=75:
            add(row)
            counts[band]+=1
    process.terminate()

for i,rows in enumerate(batches):
    path = dest/f'{i}.json' if i else Path('public/puzzles.json')
    path.write_text(json.dumps(rows,separators=(',',':')))
print(len(seen),counts)
