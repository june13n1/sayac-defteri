"""dogalgaz.src.html + limit verileri -> dogalgaz.html (81 il, herkes için)
                                     -> kisisel.js (yalnızca bu bilgisayarda; hendek_preset.json varsa)

Kullanım:  python build.py .

Kaynaklar:
  limits.txt         BOTAŞ resmi PDF'inden çıkarılan Kasım-Aralık 2026 (revize) tablo
  limits_full.json   Nisan 2026 orijinal 12 aylık tablo
  ilce_limits.json   30 Kasım 2026 ilçe istisnaları (dağıtım şirketi tablosu)
  il_koordinat.json  81 il merkezinin koordinatları (Open-Meteo geocoding, hava tahmini için)
  hendek_preset.json kişisel açılış verisi (depoda yok); kisisel.js olarak yazılır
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
koord = {k: {"ad": v["ad"], "lat": v["lat"], "lon": v["lon"]}
         for k, v in json.loads((HERE / "il_koordinat.json").read_text(encoding="utf-8")).items()}
assert set(koord) == set(rev), f"koordinatı eksik iller: {sorted(set(rev) - set(koord))}"
link_html = "".join(f' · <a href="{html.escape(u, quote=True)}">BOTAŞ aylık limitler (Nisan 2026 tablosu)</a>' for u in links if u.startswith("https://"))
src = (HERE / "dogalgaz.src.html").read_text(encoding="utf-8")

out = (src.replace("__REV__", js(rev)).replace("__ORIG__", js(orig)).replace("__NOTE__", js(note))
          .replace("__ILCE__", js({"ilce": ilce})).replace("__KOORD__", js(koord))
          .replace("__SRCLINKS__", link_html))
assert not re.search(r"__[A-Z]+__", out), "doldurulmamış yer tutucu kaldı"
(HERE / "dogalgaz.html").write_text(out, encoding="utf-8")
print("dogalgaz.html yazıldı:", len(rev), "il,", len(koord), "koordinat")

preset_file = HERE / "hendek_preset.json"
if preset_file.exists():
    preset = json.loads(preset_file.read_text(encoding="utf-8"))
    (HERE / "kisisel.js").write_text("// Kişisel açılış verisi; depoya eklenmez\nwindow.KISISEL=" + js(preset) + ";\n", encoding="utf-8")
    print("kisisel.js yazıldı (kişisel açılış verisi)")
