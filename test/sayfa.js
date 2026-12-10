// Sayfaları jsdom içinde açar: ağ kapalı, betik hataları toplanır
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const KOK = path.join(__dirname, "..");

function ac(dosya, { arama = "" } = {}) {
  const hatalar = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    if (e.type === "unhandled-exception" || e.type === undefined) hatalar.push(e.cause || e);
  });
  const html = fs.readFileSync(path.join(KOK, dosya), "utf8");
  const dom = new JSDOM(html, {
    url: "https://ornek.test/" + dosya + arama,
    runScripts: "dangerously",
    virtualConsole: vc,
    beforeParse(w) {
      w.fetch = () => Promise.reject(new Error("testte ağ yok"));
      w.confirm = () => true;
      if (!w.structuredClone) w.structuredClone = globalThis.structuredClone;
    },
  });
  return { w: dom.window, hatalar, kapat: () => dom.window.close() };
}

const veri = (dosya) => JSON.parse(fs.readFileSync(path.join(KOK, dosya), "utf8"));

module.exports = { ac, veri };
