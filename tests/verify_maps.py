"""Verify every numbered and reserve layout independently of the JavaScript generator."""
from collections import Counter
from itertools import combinations
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tools"))
from generate_boards import Logic, bits, canonical, neighbours

def geometry(terrain,n):
    assert len(terrain)==n*n and set(terrain)=={chr(65+i) for i in range(n)}
    for colour in set(terrain):
        target={i for i,c in enumerate(terrain) if c==colour}
        reached={next(iter(target))}
        stack=list(reached)
        while stack:
            for t in neighbours(n)[stack.pop()]:
                if t in target and t not in reached:
                    reached.add(t)
                    stack.append(t)
        assert reached==target, "Disconnected colour"
    def is_symmetric(transform):
        pairs={(terrain[i],terrain[transform(*divmod(i,n))]) for i in range(n*n)}
        return len(pairs)==n
    if is_symmetric(lambda r,c:(n-1-r)*n+n-1-c):return "turn"
    if is_symmetric(lambda r,c:c*n+r) or is_symmetric(lambda r,c:(n-1-c)*n+n-1-r):return "diagonal"
    return "classic"

def solution(terrain,cols,n):
    # Branch on an unfilled colour. The verifier checks row/column masks and
    # neighbour coordinates directly and does not use the generator's solver.
    regions=[[i for i,c in enumerate(terrain) if ord(c)-65==g] for g in range(n)]
    order=sorted(range(n),key=lambda g:len(regions[g]))
    found=[]
    rows=[-9]*n
    def visit(k,used):
        if k==n:
            found.append(tuple(rows))
            return
        for i in regions[order[k]]:
            r,c=divmod(i,n)
            if rows[r]!=-9 or used&(1<<c):continue
            if r and abs(rows[r-1]-c)<=1:continue
            if r+1<n and abs(rows[r+1]-c)<=1:continue
            rows[r]=c
            visit(k+1,used|(1<<c))
            rows[r]=-9
            if len(found)>1:return
    visit(0,0)
    assert found==[tuple(int(c,36) for c in cols)], (n,cols,found)

def grade(terrain):
    m=Logic(terrain);n=m.n;live=m.full;groups=m.open_groups;layers=0;sets=False
    while groups:
        opts={g:m.groups[g]&live for g in bits(groups)}
        assert all(opts.values()), "Inconsistent puzzle"
        one=next((a for a in opts.values() if a.bit_count()==1),0)
        if one:
            t=one.bit_length()-1
            live &= ~m.peers[t];groups &= ~m.cell_groups[t];continue
        erased=0
        for a in opts.values():
            common=live
            for t in bits(a):common &= m.peers[t]
            erased |= common & ~a
        if erased:
            live &= ~erased;layers+=1;continue
        for k in (2,3):
            if erased:break
            for src in range(3):
                if erased:break
                for dst in range(3):
                    if src==dst:continue
                    bins={g:{d for d in range(dst*n,(dst+1)*n) if a&m.groups[d]} for g,a in opts.items() if g//n==src}
                    eligible=[g for g,ds in bins.items() if 2<=len(ds)<=k]
                    for combo in combinations(eligible,k):
                        ds=set.union(*(bins[g] for g in combo))
                        if len(ds)==k:
                            area=0; reserved=0
                            for d in ds:area|=m.groups[d]
                            for g in combo:reserved|=m.groups[g]
                            erased=area&live&~reserved
                            if erased:break
                    if erased:break
        if not erased:return "deep"
        sets=True;live &= ~erased
    return "sets" if sets else "chains" if layers>1 else "layered" if layers else "direct"

def main():
    raw=(ROOT/'app/src/main/assets/boards.js').read_text()
    bank=json.loads(raw.split('globalThis.DOG_DOKU_BOARDS = ',1)[1].strip().removesuffix(';'))
    assert set(bank)==set(map(str,range(5,13)))
    total=reserves=available=0
    for size,tiers in bank.items():
        n=int(size);seen=set()
        assert set(tiers)=={'direct','layered','chains','sets','deep'}
        for tier,entries in tiers.items():
            assert entries
            for i,(terrain,answer,shape,free,difficulty,*reserve) in enumerate(entries):
                for t in [terrain,*reserve]:
                    assert geometry(t,n)==shape and list(Counter(t).values()).count(1)==free
                    solution(t,answer,n)
                    assert grade(t)==difficulty,(n,tier,i)
                    key=canonical(t,n)
                    assert key not in seen, "Duplicate under rotation/reflection"
                    seen.add(key)
                if difficulty!=tier:assert n<=10 and i<12 and tier in ('direct','layered','deep')
                else:available+=1
                total+=1;reserves+=len(reserve)
    print(f"{available} selectable numbered boards, {reserves} reserve variations, {total-available} additional legacy entries. All connected, unique and graded.")

if __name__=='__main__':main()
