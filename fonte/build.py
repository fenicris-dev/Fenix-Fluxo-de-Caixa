import re,sys
V=sys.argv[1] if len(sys.argv)>1 else '1.4'
h=open('parts/head.html',encoding='utf-8').read(); m=open('parts/mid.html',encoding='utf-8').read(); t=open('parts/tail.html',encoding='utf-8').read()
core=open('src/core.js',encoding='utf-8').read(); ui=open('src/ui.js',encoding='utf-8').read()
nv=open('src/nuvem.js',encoding='utf-8').read()
assert '/*@@NUVEM@@*/' in ui
ui=ui.replace('/*@@NUVEM@@*/',nv)
out=h+core+m+ui+t
open('saida.html','w',encoding='utf-8').write(out); print(len(out)//1024,'KB')
