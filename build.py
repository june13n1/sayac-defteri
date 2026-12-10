"""index.src.html + limit verileri -> index.html (genel, yayınlanan sürüm)
                                   -> hendek.html (kişisel sürüm, yalnızca bu bilgisayarda)

Kullanım:  python build.py .            (ikisini de üretir)

Kaynaklar:
  limits.txt         BOTAŞ resmi PDF'inden çıkarılan Kasım-Aralık 2026 (revize) tablo
  limits_full.json   Nisan 2026 orijinal 12 aylık tablo
  ilce_limits.json   30 Kasım 2026 ilçe istisnaları (dağıtım şirketi tablosu)
  hendek_preset.json kişisel sürümün açılış verisi (kişisel; yayınlanmaz)
"""
import html, json, re, sys
from pathlib import Path

HERE = Path(__file__).parent
SCRATCH = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE

def js(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

rev = {}
for line in (SCRATCH / "limits.txt").read_text(encoding="utf-8").splitlines():
    m = re.match(r"^(\S+)\s+([\d,]+)\s+([\d,]+)\s*$", line.strip())
    if m and m.group(1) != "İL":
        rev[m.group(1)] = [float(m.group(2).replace(",", ".")), float(m.group(3).replace(",", "."))]
assert len(rev) == 81, f"81 il bekleniyordu, {len(rev)} bulundu"

j = json.loads((SCRATCH / "limits_full.json").read_text(encoding="utf-8"))
orig = {k: v for k, v in j["original"].items() if k in rev}
links = [u for u in j.get("source", []) if "botas.gov.tr" in u and "web.archive" not in u]
filled = sum(1 for v in orig.values() for x in v if x is not None)
note = (f"Nisan–Ekim 2026: BOTAŞ'ın 3 Nisan 2026 tablosu ({len(orig)} il, {filled} değer). "
        "Kasım–Aralık 2026: BOTAŞ'ın 30 Ekim 2026 güncellemesi. "
        "2027 limitleri 8 Aralık 2026 itibarıyla açıklanmadı; 2027 ayları için 2026 tablosundaki aynı ayın değeri geçici olarak gösterilir.")
ilce = json.loads((HERE / "ilce_limits.json").read_text(encoding="utf-8"))["ilce"]
link_html = "".join(f' · <a href="{html.escape(u, quote=True)}">BOTAŞ aylık limitler (Nisan 2026 tablosu)</a>' for u in links if u.startswith("https://"))
src = (HERE / "index.src.html").read_text(encoding="utf-8")

def render(lock, preset):
    return (src.replace("__REV__", js(rev)).replace("__ORIG__", js(orig)).replace("__NOTE__", js(note))
               .replace("__ILCE__", js({"ilce": ilce})).replace("__LOCK__", js(lock)).replace("__PRESET__", js(preset))
               .replace("__SRCLINKS__", link_html))

(HERE / "index.html").write_text(render(None, None), encoding="utf-8")
print("index.html yazıldı:", len(rev), "il revize,", len(orig), "il orijinal")

preset_file = HERE / "hendek_preset.json"
if preset_file.exists():
    preset = json.loads(preset_file.read_text(encoding="utf-8"))
    lock = {"il": "SAKARYA", "ilce": "HENDEK", "key": "hendek-dogalgaz-v1", "geo": {"lat": 40.80, "lon": 30.75}}
    out = render(lock, preset)
    out = (out.replace("<title>Doğalgaz Limit Takibi</title>", "<title>Doğalgaz · Sayaç Defteri</title>")
              .replace("<h1>Doğalgaz limit takibi</h1>", "<p style=\"margin:0 0 8px\"><a href=\"ev.html\" style=\"color:#fff\">← Sayaç Defteri</a></p><h1>Hendek doğalgaz takibi</h1>"))
    assert "<title>Doğalgaz · Sayaç Defteri</title>" in out and "<h1>Hendek doğalgaz takibi</h1>" in out
    (HERE / "hendek.html").write_text(out, encoding="utf-8")
    print("hendek.html yazıldı (Sakarya / Hendek, kişisel açılış verisiyle)")
