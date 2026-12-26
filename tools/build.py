"""產生 starter.zip（空白範本）與三份離線版。用法：python tools/build.py [輸出資料夾]"""
import os,re,sys,zipfile
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(R,'dist');os.makedirs(OUT,exist_ok=True)
rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
def put(z,src,dst=None):
    p=os.path.join(R,src);n=dst or src
    if os.path.isdir(p):
        for a,_,fs in os.walk(p):
            for f in sorted(fs):put(z,os.path.relpath(os.path.join(a,f),R))
    else:z.write(p,n,zipfile.ZIP_STORED if n.endswith(('.webp','.mp4','.png')) else zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(os.path.join(R,'starter.zip'),'w') as z:
    for f in('index.html','setting.js','my-bank.js','使用說明.txt'):put(z,'starter/'+f,'我的題庫/'+f)
    for f in('app.js','style.css','parse.js','icon192.png','art/avatar.webp','LICENSE'):put(z,f,'我的題庫/'+f)
for k in('cap','gsat','business'):
    with zipfile.ZipFile(os.path.join(OUT,k+'.zip'),'w') as z:
        z.writestr('index.html',re.sub(r'<link rel="manifest"[^>]*>','',rd('index.html')).replace('<script src="catalog.js">',f'<script>window.onlyBank="{k}"</script><script src="catalog.js">').replace('data-t="cap"',f'data-t="{k}"'),zipfile.ZIP_DEFLATED)
        for f in('app.js','style.css','parse.js','catalog.js','icon192.png','LICENSE','README.md','art/avatar.webp',f'art/{k}.webp',f'art/{k}-p.webp',f'art/{k}.mp4'):put(z,f)
        put(z,k)
for f in[os.path.join(R,'starter.zip')]+[os.path.join(OUT,k+'.zip') for k in('cap','gsat','business')]:print(f,round(os.path.getsize(f)/1e6,1),'MB')
