#!/usr/bin/env python3 -I
"""Usage: python3 -I add_vi.py INPUT.json OUTPUT.json [--delay 0.4] [--limit N] [--ids 0,5,9]
Writes {"<id>": "<vi meaning>"}. Resumable (re-run continues; output saved every 25 GT calls).
Stage 1: thichhoc-dict (CC BY-SA 4.0, github thichhoc-org/thichhoc-dict) per (word,pos) for noun/verb/adj/adv.
Stage 2: Google Translate gtx fallback (function words, misses). Requires network on first run.
"""
import json,os,sys,time,glob,urllib.request,urllib.parse,re
DATA=os.environ.get('THICHHOC_DIR', '/tmp/thichhoc-dict')
RAW='https://raw.githubusercontent.com/thichhoc-org/thichhoc-dict/main/'
API='https://api.github.com/repos/thichhoc-org/thichhoc-dict/git/trees/main?recursive=1'
POSMAP={'noun':'n','verb':'v','adjective':'adj','adverb':'adv'}
GTPOS={'noun':'noun','verb':'verb','adjective':'adjective','adverb':'adverb'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
def ensure_data():
    os.makedirs(DATA,exist_ok=True)
    if glob.glob(DATA+'/*.jsonl'): return
    for t in json.loads(get(API))['tree']:
        p=t['path']
        if p.startswith('dict-en-vi/data/entries/') and p.endswith('.jsonl'):
            open(os.path.join(DATA,os.path.basename(p)),'wb').write(get(RAW+p))
def load_dict():
    E={}
    for f in glob.glob(DATA+'/*.jsonl'):
        for l in open(f,encoding='utf8'):
            r=json.loads(l); E[(r['headword'].lower(),r['pos'])]=r['senses_vi']
    return E
def pick(senses,n=3):
    out=[]
    for s in senses[:2]:
        for it in re.split(r'[;,]\s*',re.sub(r'\([^)]*\)','',s)):
            it=it.strip()
            if it and len(it)<=28 and it not in out: out.append(it)
    return ', '.join(out[:n])
def gt(w):
    u='https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&dt=bd&q='+urllib.parse.quote(w)
    return json.loads(get(u))
def gt_meaning(w,typ):
    for attempt in range(5):
        try: r=gt(w); break
        except Exception as e:
            time.sleep(5*(attempt+1))
    else: return ''
    out=[r[0][0][0].strip().lower()]
    p=GTPOS.get(typ)
    if p:
        for g in (r[1] or []):
            if g[0]==p:
                for it in g[1][:3]:
                    if it.lower() not in out and len(out)<3: out.append(it.lower())
    return ', '.join(out)
def main():
    a=sys.argv[1:]; inp,outp=a[0],a[1]
    opt=lambda k,d: a[a.index(k)+1] if k in a else d
    delay=float(opt('--delay',0.4)); limit=int(opt('--limit',0)); ids=opt('--ids',None)
    data=json.load(open(inp,encoding='utf8'))
    if ids: s={int(i) for i in ids.split(',')}; data=[x for x in data if x['id'] in s]
    if limit: data=data[:limit]
    res=json.load(open(outp,encoding='utf8')) if os.path.exists(outp) else {}
    ensure_data(); E=load_dict(); calls=0
    def save(): 
        json.dump(res,open(outp+'.tmp','w',encoding='utf8'),ensure_ascii=False,indent=0); os.replace(outp+'.tmp',outp)
    for x in data:
        k=str(x['id'])
        if res.get(k): continue
        v=x['value']; w,t=v['word'],v['type']
        m=''
        p=POSMAP.get(t)
        if p and (w.lower(),p) in E: m=pick(E[(w.lower(),p)])
        if not m:
            m=gt_meaning(w,t); calls+=1; time.sleep(delay)
            if calls%25==0: save()
        res[k]=m
    save(); print('done',len(res),'entries,',calls,'GT calls,',sum(1 for v in res.values() if not v),'empty')
main()
