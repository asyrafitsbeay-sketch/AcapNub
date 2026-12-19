from pathlib import Path
import json
exec(Path('pack.py').read_text())
Path('worker').mkdir(exist_ok=True)
Path('worker/index.js').write_text("const PAGE="+json.dumps(html,ensure_ascii=False)+";\n"+read('race.mjs').replace("export ","")+"\n"+Path('api.js').read_text())
