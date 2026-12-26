# 把題目圖片切成「文字行」與「圖塊」：文字可在手機上放大重排，圖塊維持原樣
import cv2,json,sys,glob,re,os
import numpy as np
def runs(v):
    v=np.concatenate([[0],v.astype(np.int8),[0]]);d=np.diff(v);return list(zip(np.where(d==1)[0].tolist(),np.where(d==-1)[0].tolist()))
def paren(b,x0,x1,flip=False):
    """窄高且中間凹、兩端凸的弧：'(' 或 ')'"""
    m=b[:,x0:x1]
    if flip:m=m[:,::-1]
    ys=np.where(m.sum(1)>0)[0]
    if len(ys)<14 or not 3<=x1-x0<=16:return False
    y0,y1=ys[0],ys[-1];h=y1-y0+1
    if h<(x1-x0)*2:return False
    f=lambda y:np.where(m[y]>0)[0]
    md=[f(y)[0] for y in range(y0+int(h*.4),y0+int(h*.6)) if len(f(y))];tp=[f(y)[0] for y in range(y0,y0+max(2,int(h*.12))) if len(f(y))];bt=[f(y)[0] for y in range(y1-max(1,int(h*.12)),y1+1) if len(f(y))]
    return bool(md and tp and bt) and min(tp)-np.mean(md)>=1.5 and min(bt)-np.mean(md)>=1.5 and all(len(f(y))<=7 for y in range(y0+int(h*.3),y0+int(h*.7)))
def optstart(row,c,i,P):
    """c[i] 起是否為 (A) 這種選項開頭"""
    if i+2>=len(c) or not paren(row,*c[i]):return False
    for k in(i+2,i+3):
        if k<len(c) and paren(row,*c[k],True) and c[k][1]-c[i][0]<P*2.1:return True
    return False
def bigs(b):
    n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8);return [tuple(int(v) for v in t[:4]) for t in st[1:] if (t[3]>50 or (t[2]>78 and not(t[3]<=5 and t[2]>40)))]
def analyse(path):
    """先找「左文右圖」：圖在右、中間有一條乾淨的直空白，就把圖抽出來，文字另外重排"""
    im=cv2.imread(path,0);H,W=im.shape;b=(im<170).astype(np.uint8);B=bigs(b)
    if B:
        XL=min(t[0] for t in B);Y0=min(t[1] for t in B);Y1=max(t[1]+t[3] for t in B)
        if XL>W*.34:
            z=[q for q in runs(b[Y0:Y1,int(W*.28):XL].sum(0)==0) if q[1]-q[0]>=15]
            if z:
                q=max(z,key=lambda t:t[1]-t[0]);gx=int(W*.28)+(q[0]+q[1])//2;clr=lambda a,e,d=6:b[a:e,max(0,gx-d):gx+d+1].sum()==0
                R=runs(b[:,gx:].sum(1)>0)
                for a,e in R:
                    if a>=Y1-2 and a-Y1<46 and clr(a,e,17):Y1=max(Y1,e)
                for a,e in R[::-1]:
                    if e<=Y0+2 and Y0-e<46 and clr(a,e,17):Y0=min(Y0,a)
                left=b[Y0:Y1,:gx].sum()
                if left>400 and clr(Y0,Y1):
                    f=b[Y0:Y1,gx:];xs=np.where(f.sum(0)>0)[0];b2=b.copy();b2[Y0:Y1,gx:]=0;o=core(b2,W,H,(Y0,Y1))
                    if o:
                        blk=[1,int(Y0),int(Y1),[max(0,int(gx+xs[0])-4),min(W,int(gx+xs[-1])+5)]];L=o[3];k=next((i for i,l in enumerate(L) if len(l)>4 and l[4]),len(L));L.insert(k,blk);o[3]=[l[:4] for l in L];return o
    o=core(b,W,H)
    if o:o[3]=[l[:4] for l in o[3]]
    return o
def core(b,W,H,rng=None):
    n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8)
    big=np.zeros(H,bool)
    for x,y,w,h,ar in st[1:]:
        thin=h<=5 and w>40
        if (h>50 or (w>78 and not thin)):big[max(0,y-1):y+h+1]=True
    ink=b.sum(1)>0;L=[]
    for a,z in runs(ink|big):
        if L and (a-L[-1][1]<=6 or (z-a<11 and a-L[-1][1]<=10)) and z-L[-1][0]<54 and not big[a:z].any() and not L[-1][2]:L[-1][1]=z
        else:L.append([a,z,bool(big[a:z].any())])
    # 過高的行視為圖塊；相鄰圖塊合併
    for l in L:
        if l[1]-l[0]>56:l[2]=True
    M=[]
    for l in L:
        if M and M[-1][2] and l[2]:M[-1][1]=l[1]
        elif M and M[-1][2] and l[1]-l[0]<14:M[-1][1]=l[1]
        else:M.append(l)
    # 夾在兩個圖塊中間的短文字行（圖說、座標）併入圖塊
    i=1
    while i<len(M)-1:
        if not M[i][2] and M[i-1][2] and M[i+1][2]:
            xs=np.where(b[M[i][0]:M[i][1]].sum(0)>0)[0]
            if len(xs) and (xs[-1]-xs[0]<W*.55 or b[M[i][0]:M[i][1]].sum()<900):M[i-1][1]=M[i+1][1];del M[i:i+2];continue
        i+=1
    def spread(l):
        c=runs(b[l[0]:l[1]].sum(0)>0);h=max(18,l[1]-l[0])
        if not c or l[1]-l[0]>44:return False
        gp=[c[k+1][0]-c[k][1] for k in range(len(c)-1)];return sum(g>h*1.6 for g in gp)>=2 or (c[0][0]>W*.18 and c[-1][1]-c[0][0]<W*.6)
    i=0
    while i<len(M):
        if M[i][2]:
            if i+1<len(M) and not M[i+1][2] and M[i+1][0]-M[i][1]<24 and spread(M[i+1]):M[i][1]=M[i+1][1];del M[i+1];continue
            if i and not M[i-1][2] and M[i][0]-M[i-1][1]<16 and spread(M[i-1]):M[i][0]=M[i-1][0];del M[i-1];i-=1;continue
        i+=1
    tx=[l for l in M if not l[2]]
    if not tx:return None
    hs=[l[1]-l[0] for l in tx];p=float(np.median([h for h in hs if h>18] or [0]))
    if p<20 or p>46:return None
    P=p*1.12;lines=[]
    for a,z,g in M:
        if g:lines.append([1,a,z]);continue
        row=b[a:z];ul=[]
        c=runs(row.sum(0)>0);ch=[];os_={c[k][0] for k in range(len(c)) if (k==0 or c[k][0]-c[k-1][1]>P*.12) and optstart(row,c,k,P)}
        for x0,x1 in c:
            if ch and x0 not in os_ and ((x1-ch[-1][0]<=P*1.04 and x0-ch[-1][1]<=P*.24) or x0-ch[-1][1]<=2):ch[-1][1]=x1
            else:ch.append([x0,x1])
        out=[]
        for k,(x0,x1) in enumerate(ch):
            w=x1-x0;gb=x0-ch[k-1][1] if k else 1e9;ga=ch[k+1][0]-x1 if k+1<len(ch) else 1e9
            if not out:out.append([x0,x1]);continue
            lw=ch[k-1][1]-ch[k-1][0];glue=False
            if x0 in os_:pass
            elif w<P*.52 and gb<P*.8 and gb<=ga+1:glue=True            # 句讀、右括號跟著前一個字
            elif lw<P*.52 and gb<P*.8 and k>1 and gb<ch[k-1][0]-ch[k-2][1]-1:glue=True   # 左括號跟著後一個字
            elif w<P*.62 and lw<P*.62 and gb<P*.36:glue=True          # 數字、英文連在一起
            if glue and x1-out[-1][0]<P*6.5:out[-1][1]=x1
            else:out.append([x0,x1])
        # 過長的塊（底線相連）用字距硬切
        fin=[]
        for x0,x1 in out:
            if x1-x0>P*7:
                thick=row[:max(1,int((z-a)*.86)),x0:x1].sum(0)>0;q=[r for r in runs(~thick) if r[1]-r[0]>=2];cur=0
                for s,e in q:
                    m=(s+e)//2
                    if m-cur>=P*.9:fin.append([x0+cur,x0+m]);cur=m
                fin.append([x0+cur,x1])
            else:fin.append([x0,x1])
        if any(e-s>W*.6 for s,e in fin):lines.append([1,a,z]);continue
        st=[f[0] for f in fin if f[0] in os_];lone=sum(e-q for q,e in fin)<len(st)*P*1.9
        if len(st)>1 and not lone:
            cuts=[k for k,f in enumerate(fin) if f[0] in os_ and k]+[len(fin)];p0=0
            for q in cuts:
                if q>p0:lines.append([0,a,z,fin[p0:q],fin[p0][0] in os_]);p0=q
        else:lines.append([0,a,z,fin,fin[0][0] in os_])
    T=[l for l in lines if not l[0]]
    if not T:return None
    lft=min(l[3][0][0] for l in T);R1=max(l[3][-1][1] for l in T);inn=[l[3][-1][1] for l in T if rng and l[2]>rng[0] and l[1]<rng[1]];R2=max(inn) if inn else R1;rg=lambda l:R2 if rng and l[2]>rng[0] and l[1]<rng[1] else R1;pl=None;res=[];prev=None
    for l in lines:
        if l[0]:
            xs=np.where(b[l[1]:l[2]].sum(0)>0)[0];res.append([1,l[1],l[2],[max(0,int(xs[0])-4),min(W,int(xs[-1])+5)]] if len(xs) else [1,l[1],l[2],[0,W]]);prev=None;continue
        x0=l[3][0][0];join=not l[4] and prev is not None and prev>=rg(pl)-P*1.7 and x0<lft+P*4.2
        res.append([2 if join else 0,l[1],l[2],[v for c in l[3] for v in c],bool(l[4])]);prev=l[3][-1][1];pl=l
    share=sum(l[2]-l[1] for l in res if l[0]!=1)/H
    if share<.12:return None
    return [W,H,round(P,1),res]
if __name__=='__main__':
    R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
    for g in ('cap','gsat','business'):
        ok=tot=0;sz=0
        for js in sorted(glob.glob(R+g+'/1*.js')):
            if '.flow' in js:continue
            t=open(js,encoding='utf8').read();bank=json.loads(t[t.index('=')+1:].rstrip().rstrip(';'));F={}
            for q in bank:
                for k in('ib','ir','ie'):
                    if k in q and q[k] and q[k][0] not in F:
                        tot+=1;r=analyse(R+g+'/img/'+q[k][0])
                        if r:F[q[k][0]]=r;ok+=1
            s='Object.assign(FLOW,'+json.dumps(F,separators=(',',':'))+')';open(js[:-3]+'.flow.js','w').write(s);sz+=len(s)
        print(g,ok,tot,sz//1024,'KB')
