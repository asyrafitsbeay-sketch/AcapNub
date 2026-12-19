from pathlib import Path
import base64,re
d=Path('client')
def read(n):return (d/n).read_text()
html=read('index.html').replace('<link rel="stylesheet" href="game.css">','<style>'+read('game.css')+'</style>')
js='(()=>{"use strict";\n'
for name in ['three','race','models','island','lite','sea','main']:
 code=read(name+('.js' if name=='three' else '.mjs'))
 if name=='three':
  code,ex=code.rsplit('export{',1)
  exports=','.join(':'.join(v.strip().split(' as ')[::-1]) for v in ex.split('}')[0].split(','))
 else:
  exports=','.join(re.findall('export (?:class|function|const) (\\w+)',code))
  code=code.replace('export ','').replace("await import('./lite.mjs')","lib_lite")
  code=re.sub("import (.+?) from './(\\w+)\\..+'",lambda m:'const '+m[1].replace('* as ','')+'=lib_'+m[2],code)
 js+='const lib_'+name+'=(()=>{\n'+code+'\nreturn {'+exports+'}})();\n'
js+='})();'
html=html.replace('<script type="module" src="main.mjs"></script>','<script>'+js.replace('</script','<\\/script')+'</script>')
for f in d.iterdir():
 if f.suffix in ('.webp','.woff2','.svg') and f.name in html:
  mime={'.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}[f.suffix]
  html=html.replace(f.name,'data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode())
Path('index.html').write_text(html.replace('</body>','<!--'+read('three-license.txt')+read('fredoka-license.txt')+'--></body>'))
