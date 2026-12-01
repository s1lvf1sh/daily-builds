# Independent oracle: brute force over every subset of all n^3 cells' "plausible" set.
# Does NOT use the maximal-figure idea: it enumerates subsets of cells whose three shadow squares
# are lit (a cell outside that set can never be used), then counts subsets with exactly the target shadows.
import json, random, itertools, sys
def shadows(n, cells):
    t=set();f=set();s=set()
    for (x,y,z) in cells:
        t.add((x,y));f.add((x,z));s.add((y,z))
    return t,f,s
def solve(n,T,F,S):
    allowed=[(x,y,z) for x in range(n) for y in range(n) for z in range(n) if (x,y) in T and (x,z) in F and (y,z) in S]
    m=len(allowed); assert m<=21
    count=0; mn=None
    for mask in range(1<<m):
        cells=[allowed[i] for i in range(m) if mask>>i&1]
        if shadows(n,cells)==(T,F,S):
            count+=1
            if mn is None or len(cells)<mn: mn=len(cells)
    return m,count,mn
random.seed(int(sys.argv[1]) if len(sys.argv)>1 else 1)
cases=[]
while len(cases)<60:
    n=random.choice([3,3,4])
    kind=random.random()
    if kind<0.7:
        k=random.randint(2,9)
        cells=[(random.randrange(n),random.randrange(n),random.randrange(n)) for _ in range(k)]
        T,F,S=shadows(n,cells)
    else: # random shadows, often impossible
        T=set((x,y) for x in range(n) for y in range(n) if random.random()<.45)
        F=set((x,y) for x in range(n) for y in range(n) if random.random()<.45)
        S=set((x,y) for x in range(n) for y in range(n) if random.random()<.45)
    allowed=sum(1 for x in range(n) for y in range(n) for z in range(n) if (x,y) in T and (x,z) in F and (y,z) in S)
    if allowed>16: continue
    m,c,mn=solve(n,T,F,S)
    arr=lambda P:[1 if (a,b) in P else 0 for b in range(n) for a in range(n)]  # index a + n*b
    cases.append(dict(n=n,top=arr(T),front=arr(F),side=arr(S),max=m,count=c,min=mn))
json.dump(cases,open(sys.argv[2],'w'))
print(len(cases),'cases;',sum(1 for c in cases if c['count']==0),'infeasible;',max(c['count'] for c in cases),'max count')
