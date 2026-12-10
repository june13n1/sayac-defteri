# Sayaç Defteri

[![Testler](https://github.com/june13n1/sayac-defteri/actions/workflows/test.yml/badge.svg)](https://github.com/june13n1/sayac-defteri/actions/workflows/test.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)
[![Canlı demo](https://img.shields.io/badge/canl%C4%B1-demo-2b59c3.svg)](https://june13n1.github.io/sayac-defteri/?demo=1)

Doğalgaz, elektrik, su ve yıllık ödemeleri takip eden, sunucu gerektirmeyen HTML sayfaları. 81 ilde çalışır. Sayacınızı okuyup endeksi girersiniz; sayfa bu dönemde pahalı kademeye geçip geçmeyeceğinizi ve günde ne kadar kullanabileceğinizi gösterir. Veriler yalnızca tarayıcınızda saklanır, hiçbir yere gönderilmez.

**[Canlı demo: örnek verilerle açın →](https://june13n1.github.io/sayac-defteri/?demo=1)**

> **In English:** A serverless, dependency-free web app that helps households in Turkey stay under the new tiered utility limits: BOTAŞ monthly natural-gas limits for all 81 provinces, EPDK's 3,000 kWh yearly electricity cap, and tiered water tariffs. You type in your meter reading; it tells you your daily budget, the day you will cross into the expensive tier at your current pace, and an estimated bill. The gas page fits a heating-degree-day model to your own readings and plans each day's allowance from the weather forecast. Everything runs in the browser and stays in `localStorage`. Tested with Node's test runner and jsdom on every push.

![Ana sayfa: dört kartta doğalgaz, elektrik, su ve yıllık ödeme özetleri](docs/ana.png)

## Sayfalar

| Dosya | Ne yapar |
|---|---|
| `index.html` | Ana sayfa: diğer sayfaların özetini kartlarda gösterir |
| `dogalgaz.html` | Doğalgaz kademe takibi: 81 il ve Aralık ilçe istisnaları (BOTAŞ limitleri), hava tahminine göre günlük plan, tasarruf deneyi |
| `elektrik.html` | 2027 yıllık 3.000 kWh sınırı (EPDK, tüm Türkiye) ve son kaynak tarifesine geçiş tarihi |
| `su.html` | Kademeli su tarifesi: kademeleri ve fiyatları faturanızdan girersiniz; Sakarya SASKİ Konut‑2 hazır |
| `takvim.html` | MTV, emlak vergisi, sigorta, DASK ve muayene son günleri |
| `hatirlatici.vbs` | Windows için haftalık "sayacı oku" hatırlatması |

![Doğalgaz sayfası: günlük bütçe, aylara göre limit çubukları ve hava tahminine göre günlük plan](docs/dogalgaz.png)

<details>
<summary>Elektrik, su ve yıllık ödemeler sayfaları</summary>

![Elektrik sayfası](docs/elektrik.png)
![Su sayfası](docs/su.png)
![Yıllık ödemeler sayfası](docs/takvim.png)

</details>

## Kullanım

[Canlı sürümü](https://june13n1.github.io/sayac-defteri/) açın ya da dosyaları indirip `index.html`'i tarayıcıda açın. Kurulum gerekmez. İlk açılışta "Örnek verilerle göster" ile sayfaların dolu hâlini görebilir, sonra "Örnek verileri temizle" ile kendi verilerinize geçebilirsiniz.

- **Doğalgaz:** İlinizi seçin, son faturanızdaki okuma tarihini ve endeksini girin. Hava tahmini il merkezine göredir; "Konumu ayarla" kutusuna ilçenizi yazarsanız oranın tahmini kullanılır.
- **Su:** Su tarifesi il ve ilçeye göre değişir. Faturanızdaki kademe sınırlarını ve m³ fiyatlarını bir kez girin.
- **Elektrik ve takvim:** Kurallar ülke genelinde aynıdır.

Veriler her cihazın kendi tarayıcısında tutulur; telefonda girdiğiniz okumalar bilgisayarda görünmez.

### Kendi verinizle açılış (isteğe bağlı)

`dogalgaz.html` diskten açıldığında, aynı klasörde `kisisel.js` varsa oradaki değerlerle başlar. Bu dosya `.gitignore`'dadır. Üretmek için:

```powershell
Copy-Item hendek_preset.example.json hendek_preset.json
python build.py .
```

### Haftalık hatırlatma (pazar 20:00)

PowerShell'de, bu klasördeyken:

```powershell
$act = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$PWD\hatirlatici.vbs`""
$trg = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At 20:00
Register-ScheduledTask -TaskName 'Sayac Defteri hatirlatici' -Action $act -Trigger $trg -Settings (New-ScheduledTaskSettingsSet -StartWhenAvailable)
```

## Nasıl hesaplıyor

**Doğalgaz kademesi.** BOTAŞ her il için aylık bir limit açıklar; günlük limit, aylık limitin o ayın gün sayısına bölünmesidir. Okuma dönemi iki aya yayıldığında tüketim günlere eşit dağıtılır ve her ayın payı o ayın limitiyle karşılaştırılır. Bir ay aşılırsa o ayın tüketiminin tamamı Kademe‑2 fiyatından faturalanır. Bu yüzden "kalan günlük bütçe", dönemdeki en düşük günlük limit üzerinden hesaplanır.

**Hava tahminine göre plan.** Isınma için harcanan gaz, dış sıcaklıkla neredeyse doğrusal değişir. Sayfa her okuma aralığı için MGM yöntemiyle derece‑gün (ortalama sıcaklık ≤ 15 °C ise 18 − T) hesaplar ve `tüketim = A × gün + B × derece‑gün` modelini sizin okumalarınıza ağırlıklı en küçük kareler ile oturtur. A sıcak su ve ocak gibi sabit kullanımı, B evin ısı kaybını temsil eder. Model hazır olunca kalan bütçe, 16 günlük tahmine göre soğuk günlere biraz fazla, ılık günlere az olacak şekilde bölünür. Okuma azken kaba bir varsayılana düşer ve bunu ekranda söyler.

**Tasarruf deneyi.** Kombiyi kıstığınız günü kaydedersiniz; sonraki okumalarda gerçek tüketim, aynı havada eski alışkanlığınızla beklenen tüketimle karşılaştırılır. Böylece "hava ısındığı için mi azaldı, ben mi kıstım" sorusu ayrılır.

**Elektrik.** 2027'de okuma tarihi o yıl içinde olan faturaların toplamı 3.000 kWh'yi geçerse, aşılan okumanın ayından sonraki üçüncü ayın 1'inden itibaren son kaynak tarifesine geçilir. Sayfa bu tarihi ve bugünkü hızla sınırın aşılacağı günü hesaplar.

**Su.** Kademe sınırları ve fiyatlar kullanıcıdan alınır; "dilimli" ya da "tümü üst kademe" yöntemi ve gün sayısına göre oranlama seçilebilir, çünkü idareler bunu farklı uygular. KDV su için %1, atıksu için %10'dur.

## Tasarım kararları

- **Sunucu yok, bağımlılık yok.** Her sayfa tek bir HTML dosyası. Çevrimdışı açılır, diskten çift tıklayınca çalışır; kişisel veri hiçbir sunucuya gitmez.
- **Veri tarayıcıda.** Her sayfa kendi kaydını `localStorage`'da tutar ve ana sayfa için kısa bir özet yazar. Eski sürümlerin kayıtları yeni anahtarlara kendiliğinden taşınır.
- **Kaynağı gösterilen sayılar.** Limitler, oranlar ve kurallar resmî metinlerden alındı; her sayfanın altında kaynak bağlantısı var. Doğrulanmamış varsayımlar aşağıda ayrıca yazılı.
- **Erişilebilirlik.** Klavyeyle kullanılabilir, grafiklerin metin karşılığı var, renk tek başına anlam taşımaz, açık ve koyu temayı izler.

## Geliştirme

```powershell
npm install
npm test          # jsdom ile sayfaları açıp hesapları dener
python build.py . # dogalgaz.html'i kaynaktan üretir
```

`dogalgaz.html`, `dogalgaz.src.html` ile veri dosyalarından üretilir. GitHub Actions her yüklemede üretilen dosyanın güncel olduğunu ve testlerin geçtiğini denetler.

| Dosya | İçerik |
|---|---|
| `limits.txt` | BOTAŞ Kasım–Aralık 2026 (30 Ekim güncellemesi) il limitleri |
| `limits_full.json` | BOTAŞ Nisan 2026 tablosu, 12 ay |
| `ilce_limits.json` | 30 Kasım 2026 Aralık ilçe istisnaları |
| `il_koordinat.json` | 81 il merkezinin koordinatları (Open-Meteo geocoding) |
| `test/` | Kademe, limit, fatura ve son kaynak tarifesi testleri |

Limitler ve tarifeler değiştikçe bu dosyalar ve sayfalardaki fiyat sabitleri elle güncellenmelidir.

## Veri kaynakları

- Doğalgaz: BOTAŞ aylık tüketim limitleri ve Kademeli Fiyat Uygulaması Esasları. Aralık ilçe istisnaları bir dağıtım şirketinin 33 ili kapsayan tablosundan; diğer illerde istisna varsa limit tabloya elle girilebilir.
- Elektrik: EPDK Kurul Kararı 15005, Resmî Gazete 31.10.2026.
- Su: SASKİ 1 Aralık 2026 tarife listesi (hazır tarife).
- Hava: [Weather data by Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0); derece-gün MGM yöntemiyle.
- Takvim: 197 ve 1319 sayılı Kanunlar, GİB, TÜVTÜRK.

## Uyarılar

Hesaplar tahmindir, resmî fatura değildir. Doğalgaz hesabı gerçek bir faturayla karşılaştırıldı ve %1'in altında fark verdi. Doğrulanmamış varsayımlar:

- **Doğalgaz:** Dönem tüketiminin günlere eşit dağıtıldığı ve okuma gününün hangi uçtan sayıldığı resmî metinde yazmıyor.
- **Su:** Kademenin her m³'e mi tüm tüketime mi uygulandığı idareye göre değişebilir; sayfada ikisi de seçilebilir.
- **Elektrik:** Günlük 8 kWh kademe sınırı ve birim fiyatlar haber kaynaklı.

Bu proje BOTAŞ, EPDK, su idareleri veya dağıtım şirketleriyle bağlantılı değildir.

## Lisans

[MIT](LICENSE)
