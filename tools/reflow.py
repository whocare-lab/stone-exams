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
    """圖形、表格、方框的連通塊；只是文字加底線的不算"""
    hl=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((1,34),np.uint8));nb=b&~hl;o=[]
    n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8)
    for x,y,w,h,ar in st[1:]:
        if h>54:o.append((int(x),int(y),int(w),int(h)));continue
        if w<=78 or h<=5:continue
        rows=runs(hl[y:y+h,x:x+w].sum(1)>30);box=len(rows)>1 and rows[-1][0]-rows[0][0]>14
        m,l2,s2,_=cv2.connectedComponentsWithStats(nb[y:y+h,x:x+w],connectivity=8)
        if box or any(t[2]>78 for t in s2[1:]) or not rows:o.append((int(x),int(y),int(w),int(h)))
    return o
def deframe(b):
    """整段選文外面的大方框：只擦掉外框線，裡面的字照常重排；裡面還有格線的是表格，不動"""
    H,W=b.shape;n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8);hit=0
    for i in range(1,n):
        x,y,w,h,ar=st[i]
        if w<W*.78 or h<60:continue
        m=(lab[y:y+h,x:x+w]==i).astype(np.uint8);r=m.sum(1)>w*.9;c=m.sum(0)>h*.9
        top=[k for k in np.where(r)[0]];lf=[k for k in np.where(c)[0]]
        if not top or not lf:continue
        ends=lambda v,L,d=9:bool(v) and v[0]<d and v[-1]>L-d and all(k<d or k>L-d for k in v)
        if not ends(top,h) or not ends(lf,w):continue
        if len(runs(m.sum(1)>w*.45))>2 or len(runs(m.sum(0)>h*.45))>2:continue
        t=max([k for k in top if k<9])+1;u=min(k for k in top if k>h-9);l=max(k for k in lf if k<9)+1;q=min(k for k in lf if k>w-9)
        z=np.zeros_like(m);z[:t]=1;z[u:]=1;z[:,:l]=1;z[:,q:]=1;b[y:y+h,x:x+w][(z>0)&(m>0)]=0;hit+=1
    return hit
def analyse(path):
    """先找「左文右圖」：圖在右、中間有一條乾淨的直空白，就把圖抽出來，文字另外重排"""
    im=cv2.imread(path,0);H,W=im.shape;b=(im<170).astype(np.uint8);deframe(b);B=bigs(b)
    if B:
        XL=min(t[0] for t in B);Y0=min(t[1] for t in B);Y1=max(t[1]+t[3] for t in B)
        if XL>W*.34:
            z=[q for q in runs(b[Y0:Y1,int(W*.28):XL].sum(0)==0) if q[1]-q[0]>=15]
            if z:
                q=max(z,key=lambda t:t[1]-t[0]);gx=int(W*.28)+(q[0]+q[1])//2;clr=lambda a,e,d=6:b[a:e,max(0,gx-d):gx+d+1].sum()==0
                far=lambda a,e:clr(a,e) and (clr(a,e,17) or np.where(b[a:e,gx:].sum(0)>0)[0][0]>=45 or cv2.morphologyEx(b[a:e,gx:],cv2.MORPH_OPEN,np.ones((1,int(W*.2)),np.uint8)).any())
                R=runs(b[:,gx:].sum(1)>0)
                for a,e in R:
                    if a>=Y1-2 and a-Y1<46 and far(a,e):Y1=max(Y1,e)
                for a,e in R[::-1]:
                    if e<=Y0+2 and Y0-e<46 and far(a,e):Y0=min(Y0,a)
                left=b[Y0:Y1,:gx].sum()
                if left>400 and clr(Y0,Y1):
                    f=b[Y0:Y1,gx:];xs=np.where(f.sum(0)>0)[0];b2=b.copy();b2[Y0:Y1,gx:]=0;o=core(b2,W,H,(Y0,Y1))
                    # 圖被切到、或圖的標示還留在文字行裡，就不重排
                    cut=lambda y:0<y<H and bool((b[y-1,gx:]&b[y,gx:]).any())
                    if cut(Y0) or cut(Y1):o=None
                    if o:
                        for l in o[3]:
                            if l[0]!=1 and l[2]>Y0-80 and l[1]<Y1+80:
                                v=l[3];pp=o[2]
                                if any(v[t+1]<gx+40 and v[t+2]>gx-40 and v[t+2]-v[t+1]>pp*.95 for t in range(0,len(v)-2,2)) or v[0]>gx-10:o=None;break
                    if o:
                        blk=[1,int(Y0),int(Y1),[max(0,int(gx+xs[0])-4),min(W,int(gx+xs[-1])+5)]];L=o[3];k=next((i for i,l in enumerate(L) if len(l)>4 and l[4]),len(L));L.insert(k,blk);o[3]=[l[:4] for l in L];return o
    o=core(b,W,H)
    if o:o[3]=[l[:4] for l in o[3]]
    return o
def core(b,W,H,rng=None):
    big=np.zeros(H,bool)
    for x,y,w,h in bigs(b):big[max(0,y-1):y+h+1]=True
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
    def cols(l):
        c=runs(b[l[0]:l[1]].sum(0)>0);h=max(18,l[1]-l[0]);return l[1]-l[0]<=60 and sum(c[k+1][0]-c[k][1]>h*1.5 for k in range(len(c)-1))>=2
    i=0
    while i<len(M):
        if M[i][2]:
            if i+1<len(M) and not M[i+1][2] and M[i+1][0]-M[i][1]<64 and cols(M[i+1]):M[i][1]=M[i+1][1];del M[i+1];continue
            if i and not M[i-1][2] and M[i][0]-M[i-1][1]<64 and cols(M[i-1]):M[i][0]=M[i-1][0];del M[i-1];i-=1;continue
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
        if any(e-s>min(W*.6,P*9.5) for s,e in fin):lines.append([1,a,z]);continue
        st=[f[0] for f in fin if f[0] in os_];lone=sum(e-q for q,e in fin)<len(st)*P*1.9
        if len(st)>1 and not lone:
            cuts=[k for k,f in enumerate(fin) if f[0] in os_ and k]+[len(fin)];p0=0
            for q in cuts:
                if q>p0:lines.append([0,a,z,fin[p0:q],fin[p0][0] in os_]);p0=q
        else:lines.append([0,a,z,fin,fin[0][0] in os_])
    T=[l for l in lines if not l[0]]
    if not T:return None
    # 保守檢查：圖的零散部件漏進文字行，就整題放棄重排
    blk=any(l[0]==1 for l in lines) or rng
    for l in T:
        c=l[3];wide_=[k for k in range(len(c)-1) if c[k+1][0]-c[k][1]>P*2.4]
        if wide_ and blk:return None
        if blk and c[0][0]>W*.42:return None
        if blk and l[4] and c[-1][1]-c[0][0]<P*2.1:return None
    # 直排文字（座標軸名稱）
    one=0
    for l in T:
        one=one+1 if len(l[3])==1 and l[3][0][1]-l[3][0][0]<P*1.5 and not l[4] else 0
        if one>=3 and blk:return None
    lft=min(l[3][0][0] for l in T);R1=max(l[3][-1][1] for l in T);inn=[l[3][-1][1] for l in T if rng and l[2]>rng[0] and l[1]<rng[1]];R2=max(inn) if inn else R1;rg=lambda l:R2 if rng and l[2]>rng[0] and l[1]<rng[1] else R1;pl=None;res=[];prev=None
    for l in lines:
        if l[0]:
            xs=np.where(b[l[1]:l[2]].sum(0)>0)[0];res.append([1,l[1],l[2],[max(0,int(xs[0])-4),min(W,int(xs[-1])+5)]] if len(xs) else [1,l[1],l[2],[0,W]]);prev=None;continue
        x0=l[3][0][0];join=not l[4] and prev is not None and prev>=rg(pl)-P*1.7 and x0<lft+P*4.2
        res.append([2 if join else 0,l[1],l[2],[v for c in l[3] for v in c],bool(l[4])]);prev=l[3][-1][1];pl=l
    share=sum(l[2]-l[1] for l in res if l[0]!=1)/H
    if share<.12:return None
    return [W,H,round(P,1),res]
# 人工逐張看過後，決定直接顯示原卷圖片的題目（重排後會看錯或選項大小不一）
SKIP=set('''cap-s115-47 cap-s114-38 cap-s114-39 cap-s114-34 cap-c115-21 cap-s114-4 cap-s114-17 cap-s114-24 cap-s113-38 cap-s113-9 cap-s113-1
cap-s113-34 cap-s113-26 cap-s113-27 cap-c113-18 cap-s112-22 cap-s112-23 cap-s112-24 cap-s112-36 cap-s112-35 cap-c112-3 cap-c112-23 cap-s113-3 cap-s113-16
cap-s111-25 cap-s111-34 cap-s111-48 cap-s111-23 cap-c111-7 gsat-nat115-r17 gsat-nat113-21 gsat-112-7 gsat-nat111-10 gsat-nat115-21
cap-c112-r30 gsat-114-r32 b113-8-463.3-618.7 b112-8-559.2-752.6 b111-9-336.3-420.7 b111-8-361.9-552.6 b113-10-420.3-621 b112-9-407.1-577.6'''.split())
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
                        tot+=1;r=None if q[k][0][:-5] in SKIP else analyse(R+g+'/img/'+q[k][0])
                        if r:F[q[k][0]]=r;ok+=1
            s='Object.assign(FLOW,'+json.dumps(F,separators=(',',':'))+')';open(js[:-3]+'.flow.js','w').write(s);sz+=len(s)
        print(g,ok,tot,sz//1024,'KB')
