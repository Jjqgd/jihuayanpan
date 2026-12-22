# -*- coding: utf-8 -*-
import base64, io, os, sys, re
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
out_path = r"C:\Users\xiaogezi\Desktop\计划研判系统\计划研判系统.html"
logo_src = os.path.join(here, "logo_new_clean.png")

def read(name):
    with open(os.path.join(here, name), "r", encoding="utf-8") as f:
        return f.read()

def safe_js(js):
    # 防止内联脚本被 </script> 提前截断
    return re.sub(r"</script", r"<\/script", js, flags=re.I)

css = read("style.css")
xlsx = safe_js(read("xlsx.full.min.js"))
parser = safe_js(read("parser.js"))
rules = safe_js(read("rules.js"))
export = safe_js(read("export.js"))
app = safe_js(read("app.js"))
seed = read("seed_plan.json")
tpl = read("template.html")

# logo 压缩（宽 440，白底 JPEG）
img = Image.open(logo_src).convert("RGB")
w, h = img.size
nw = 440
nh = int(round(h * nw / w))
img = img.resize((nw, nh), Image.LANCZOS)
buf = io.BytesIO()
img.save(buf, "JPEG", quality=86, optimize=True)
b64 = base64.b64encode(buf.getvalue()).decode("ascii")
logo_uri = "data:image/jpeg;base64," + b64

html = tpl
html = html.replace("/*__CSS__*/", css)
html = html.replace("/*__XLSX__*/", xlsx)
html = html.replace("/*__PARSER__*/", parser)
html = html.replace("/*__RULES__*/", rules)
html = html.replace("/*__EXPORT__*/", export)
html = html.replace("/*__SEED__*/", seed)
html = html.replace("/*__APP__*/", app)
html = html.replace("__LOGO__", logo_uri)

with open(out_path, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)

print("built:", out_path, os.path.getsize(out_path), "bytes; logo:", len(logo_uri), "chars")