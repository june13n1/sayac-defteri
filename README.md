# Sayaç Defteri

Doğalgaz, elektrik, su ve yıllık ödemeleri takip eden, sunucu gerektirmeyen HTML sayfaları. 81 ilde çalışır. Sayacınızı okuyup endeksi girersiniz; sayfa bu dönemde pahalı kademeye geçip geçmeyeceğinizi ve günde ne kadar kullanabileceğinizi gösterir. Veriler yalnızca tarayıcınızda (localStorage) saklanır, hiçbir yere gönderilmez.

## Sayfalar

| Dosya | Ne yapar |
|---|---|
| `index.html` | Ana sayfa: diğer sayfaların özetini kartlarda gösterir |
| `dogalgaz.html` | Doğalgaz kademe takibi: 81 il ve Aralık ilçe istisnaları (BOTAŞ limitleri), hava tahminine göre günlük plan, tasarruf deneyi |
| `elektrik.html` | 2027 yıllık 3.000 kWh sınırı (EPDK, tüm Türkiye) ve son kaynak tarifesine geçiş tarihi |
| `su.html` | Kademeli su tarifesi: kademeleri ve fiyatları faturanızdan girersiniz; Sakarya SASKİ Konut‑2 hazır |
| `takvim.html` | MTV, emlak vergisi, sigorta, DASK ve muayene son günleri |
| `hatirlatici.vbs` | Windows için haftalık "sayacı oku" hatırlatması |

## Kullanım

Dosyaları indirip `index.html`'i tarayıcıda açın. Kurulum gerekmez.

- **Doğalgaz:** İlinizi seçin, son faturanızdaki okuma tarihini ve endeksini girin. Hava tahmini il merkezine göredir; "Konumu ayarla" kutusuna ilçenizi yazarsanız oranın tahmini kullanılır.
- **Su:** Su tarifesi il ve ilçeye göre değişir. Faturanızdaki kademe sınırlarını ve m³ fiyatlarını bir kez girin.
- **Elektrik ve takvim:** Kurallar ülke genelinde aynıdır.

Sayfalar arasında özet paylaşımı, dosyaların aynı klasörden aynı tarayıcıyla (Edge veya Chrome) açılmasına dayanır.

### Kendi verinizle açılış (isteğe bağlı)

`dogalgaz.html` ilk açılışta, aynı klasörde `kisisel.js` varsa oradaki değerlerle başlar. Bu dosya `.gitignore`'dadır. Üretmek için:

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

## Geliştirme

`dogalgaz.html`, `dogalgaz.src.html` ile veri dosyalarından üretilir: `python build.py .`

| Dosya | İçerik |
|---|---|
| `limits.txt` | BOTAŞ Kasım–Aralık 2026 (30 Ekim güncellemesi) il limitleri |
| `limits_full.json` | BOTAŞ Nisan 2026 tablosu, 12 ay |
| `ilce_limits.json` | 30 Kasım 2026 Aralık ilçe istisnaları |
| `il_koordinat.json` | 81 il merkezinin koordinatları (Open-Meteo geocoding) |

Limitler ve tarifeler değiştikçe bu dosyalar ve sayfalardaki fiyat sabitleri elle güncellenmelidir.

## Veri kaynakları

- Doğalgaz: BOTAŞ aylık tüketim limitleri ve Kademeli Fiyat Uygulaması Esasları. Aralık ilçe istisnaları bir dağıtım şirketinin 33 ili kapsayan tablosundan; diğer illerde istisna varsa limit tabloya elle girilebilir.
- Elektrik: EPDK Kurul Kararı 15005, Resmî Gazete 31.10.2026.
- Su: SASKİ 1 Aralık 2026 tarife listesi (hazır tarife).
- Hava: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0); derece-gün MGM yöntemiyle.
- Takvim: 197 ve 1319 sayılı Kanunlar, GİB, TÜVTÜRK.

## Uyarılar

Hesaplar tahmindir, resmî fatura değildir. Doğrulanmamış varsayımlar:

- **Doğalgaz:** Dönem tüketiminin günlere eşit dağıtıldığı ve okuma gününün hangi uçtan sayıldığı resmî metinde yazmıyor.
- **Su:** Kademenin her m³'e mi tüm tüketime mi uygulandığı idareye göre değişebilir; sayfada ikisi de seçilebilir.
- **Elektrik:** Günlük 8 kWh kademe sınırı ve birim fiyatlar haber kaynaklı.

Bu proje BOTAŞ, EPDK, su idareleri veya dağıtım şirketleriyle bağlantılı değildir.
