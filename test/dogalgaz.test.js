const test = require("node:test");
const assert = require("node:assert/strict");
const { ac, veri } = require("./sayfa");

const yakin = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b} bekleniyordu`);

let s;
test.before(() => { s = ac("dogalgaz.html"); });
test.after(() => s.kapat());

test("sayfa hatasız açılır ve 81 il listelenir", () => {
  assert.deepEqual(s.hatalar, []);
  assert.equal(s.w.document.getElementById("il").options.length, 81);
});

test("limitler: BOTAŞ 30 Ekim 2026 güncellemesi ve geçici 2027 değeri", () => {
  const { limitFor } = s.w.__calc;
  assert.equal(limitFor("SAKARYA", 2026, 12).v, 251.3);
  const ocak = limitFor("SAKARYA", 2027, 1);
  assert.equal(ocak.tmp, true, "2027 limiti açıklanmadığı için geçici işaretlenmeli");
});

test("Aralık ilçe istisnası il genelinin yerine geçer", () => {
  const { baseLimit } = s.w.__calc;
  const ilce = veri("ilce_limits.json").ilce;
  const il = Object.keys(ilce)[0];
  const ad = Object.keys(ilce[il])[0];
  assert.equal(baseLimit(il, 2026, 12, ad).v, ilce[il][ad]["2026-12"]);
});

test("okuma dönemi aylara bölünür", () => {
  const { split } = s.w.__calc;
  const p = Array.from(split("2026-12-03", "2027-01-02"), (x) => [x.y, x.m, x.d]);
  assert.deepEqual(p, [[2026, 12, 29], [2027, 1, 1]]);
});

const donem = (o = {}) => Object.assign({
  il: "SAKARYA", ilce: "", mode: "tek", hane: 1, K: 1, hv: 10.5, p1: 1.3, p2: 2, kdv: 20, ov: {},
  lastD: "2026-12-03", lastV: 1000, nextD: "2027-01-02", reads: [{ d: "2026-12-08", v: 1050 }],
}, o);

test("sınır = gün × en düşük günlük limit; aşan ayın tamamı Kademe-2", () => {
  const c = s.w.__calc.calc(donem());
  yakin(c.allowed, 30 * 8.11);            // Aralık: 251,30 / 31 = 8,11
  assert.equal(c.used, 50);
  assert.equal(c.avg, 10);
  yakin(c.perDayLeft, (243.3 - 50) / 25);
  assert.ok(c.months.every((m) => m.over), "günde 10 Sm³ iki ayda da sınırı aşar");
  yakin(c.cost, 300 * 10.5 * 2);          // tüm tüketim Kademe-2 fiyatından
  yakin(c.cost1, 300 * 10.5 * 1.3);
});

test("tam sınırda kalan tüketim Kademe-1 sayılır", () => {
  const c = s.w.__calc.calc(donem({ reads: [{ d: "2026-12-08", v: 1000 + 5 * 8.11 }] }));
  assert.equal(c.months[0].over, false);
});

test("düzeltme katsayısı tüketimi Sm³'e çevirir", () => {
  const c = s.w.__calc.calc(donem({ K: 1.02 }));
  yakin(c.used, 51);
});

test("açıklanmamış 2027 limiti geçici işaretlenir, belirleyici ay doğru seçilir", () => {
  const c = s.w.__calc.calc(donem());
  assert.equal(c.months[0].L.tmp, false);
  assert.equal(c.months[1].L.tmp, true);
  assert.equal(c.tight.m, 12, "Sakarya'da Aralık günlük limiti (8,11) Ocak geçici değerinden (8,49) düşük");
});

test("hatalı girişte açıklayıcı hata döner", () => {
  const { calc } = s.w.__calc;
  assert.match(calc(donem({ nextD: "2026-12-01" })).err, /sonra olmalı/);
  assert.match(calc(donem({ reads: [{ d: "2026-12-08", v: 900 }] })).err, /küçük/);
  assert.match(calc(donem({ lastD: "2026-03-01" })).err, /4 Nisan 2026/);
});

test("Türkçe sayı yazımı okunur", () => {
  const { parseTR } = s.w.__calc;
  assert.equal(parseTR("1.234,5"), 1234.5);
  assert.equal(parseTR("4277,4"), 4277.4);
  assert.equal(parseTR("2322"), 2322);
  assert.ok(Number.isNaN(parseTR("abc")));
});

test("derece-gün: MGM yöntemi (ortalama ≤ 15 °C ise 18 − T)", () => {
  const { hdd } = s.w.__calc;
  assert.equal(hdd(15), 3);
  assert.equal(hdd(15.1), 0);
  assert.equal(hdd(0), 18);
});

test("hava modeli: yeterli okumada sabit yük ve derece-gün katsayısını bulur", () => {
  const { fit } = s.w.__calc;
  const A = 0.8, B = 0.6;
  const iv = [35, 70, 105, 140].map((H) => ({ n: 7, H, q: A * 7 + B * H }));
  const m = fit(iv);
  assert.equal(m.kind, "reg");
  yakin(m.A, A, 1e-9);
  yakin(m.B, B, 1e-9);
});

test("hava modeli: az okumada kaba tahmine düşer", () => {
  const m = s.w.__calc.fit([{ n: 28, H: 190, q: 138 }, { n: 5, H: 70, q: 45 }]);
  assert.equal(m.kind, "kaba");
  assert.equal(m.A, 0.4);
});
