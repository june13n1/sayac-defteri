const test = require("node:test");
const assert = require("node:assert/strict");
const { ac } = require("./sayfa");

const yakin = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b} bekleniyordu`);

test.describe("su", () => {
  let s, S;
  test.before(() => {
    s = ac("su.html", { arama: "?demo=1" });
    S = s.w.__su.S;
  });
  test.after(() => s.kapat());

  test("sayfa hatasız açılır, örnek veride SASKİ tarifesi yüklü", () => {
    assert.deepEqual(s.hatalar, []);
    assert.equal(S.tar.t.length, 3);
  });

  test("dilimli: her m³ kendi kademesinden (20 m³, 30 gün)", () => {
    S.dil = true; S.gun = true; S.disc = 0;
    // 15 × (26,53 + 10,61) + 5 × (39,80 + 15,92) + KDV (su %1, atıksu %10) + ÇTV 4 TL/m³
    yakin(s.w.__su.bill(20, 30).total, 945.5445);
  });

  test("tümü üst kademe: bütün tüketim 2. kademeden", () => {
    S.dil = false;
    yakin(s.w.__su.bill(20, 30).total, 1234.2);
    S.dil = true;
  });

  test("gün sayısına göre: 45 günde 1. kademe sınırı 22,5 m³", () => {
    const b = s.w.__su.bill(20, 45);
    yakin(b.bounds[0], 22.5);
    assert.equal(b.tier, 0);
  });

  test("indirim su ve atıksuya uygulanır, ÇTV'ye uygulanmaz", () => {
    S.disc = 65;
    yakin(s.w.__su.bill(10, 30).total, (265.3 + 106.1) * 0.35 + 265.3 * 0.35 * 0.01 + 106.1 * 0.35 * 0.1 + 40);
    S.disc = 0;
  });
});

test.describe("elektrik", () => {
  let s;
  test.before(() => { s = ac("elektrik.html"); });
  test.after(() => s.kapat());

  test("sayfa hatasız açılır", () => assert.deepEqual(s.hatalar, []));

  test("son kaynak tarifesi: aşılan okuma ayından sonraki 3. ayın 1'i (EPDK örnekleri)", () => {
    const { skStart } = s.w.__el;
    assert.equal(skStart("2026-10-15"), "2027-01-01");
    assert.equal(skStart("2026-12-05"), "2027-03-01");
    assert.equal(skStart("2027-06-30"), "2027-09-01");
    assert.equal(skStart("2027-07-31"), "2027-10-01");
  });

  test("günde 10 kWh ile yıl sonu 3.650 kWh, sınır Ekim'de aşılır", () => {
    const S = s.w.__el.S;
    Object.assign(S, { baseD: "2026-12-20", baseV: 10000, reads: [{ d: "2027-01-19", v: 10300 }], pL: 3.24, pH: 4.86 });
    const c = s.w.__el.calc();
    assert.equal(c.proj, 3650);
    assert.equal(c.cross, "2027-10-16");
    assert.equal(c.billD, "2027-10-20", "aşımı gösteren fatura okuması, okuma günü 20");
    assert.equal(c.sk, "2028-01-01");
    yakin(c.month, 8 * 30 * 3.24 + 2 * 30 * 4.86);   // günlük 8 kWh'ye kadar düşük fiyat
  });
});

test("elektrik: aşım okumayla ayın son günlerine kayarsa son kaynak bir ay sonra", () => {
  const s = ac("elektrik.html");
  const { billAfter } = s.w.__el;
  assert.equal(billAfter("2027-09-12", "2026-12-20"), "2027-09-20");
  assert.equal(billAfter("2027-09-25", "2026-12-20"), "2027-10-20");
  assert.equal(billAfter("2027-02-10", "2026-12-31"), "2027-02-28", "kısa ayda ayın son günü");
  s.kapat();
});

test("elektrik: sınır aşıldıysa aşım günü okumalar arasından bulunur", () => {
  const s = ac("elektrik.html");
  const S = s.w.__el.S;
  Object.assign(S, { baseD: "2026-12-20", baseV: 10000, reads: [{ d: "2027-06-19", v: 11500 }, { d: "2027-09-17", v: 13100 }] });
  const c = s.w.__el.calc();
  assert.equal(c.cross, "2027-09-12");     // 1.500 kWh'ye 90 günde 1.600 kWh ile 85 gün
  assert.equal(c.billD, "2027-09-20");
  assert.equal(c.sk, "2027-12-01");
  s.kapat();
});

test("su: dönem sonundan sonraki okuma uyarı verir", () => {
  const s = ac("su.html", { arama: "?demo=1" });
  const S = s.w.__su.S;
  assert.equal(s.w.__su.calc().late, false);
  S.reads = S.reads.concat({ d: "2099-01-01", v: 2000 });
  assert.equal(s.w.__su.calc().late, true);
  s.kapat();
});

test("takvim ve ana sayfa hatasız açılır", () => {
  for (const f of ["takvim.html", "index.html"]) {
    const s = ac(f);
    assert.deepEqual(s.hatalar, [], f);
    s.kapat();
  }
});
