# Hendek ev takibi

Doğalgaz, elektrik, su ve yıllık ödemeleri takip eden, internet sunucusu gerektirmeyen HTML sayfaları. Sayacınızı okuyup endeksi girersiniz; sayfa bu dönemde pahalı kademeye geçip geçmeyeceğinizi ve günde ne kadar kullanabileceğinizi gösterir. Veriler yalnızca tarayıcınızda (localStorage) saklanır, hiçbir yere gönderilmez.

Sakarya / Hendek için hazırlandı; doğalgaz sayfasının genel sürümü (`index.html`) 81 ilde çalışır.

## Sayfalar

| Dosya | Ne yapar |
|---|---|
| `ev.html` | Ana sayfa: diğer sayfaların özetini kartlarda gösterir |
| `index.html` | Doğalgaz kademe takibi, 81 il (BOTAŞ limitleri) |
| `hendek.html` | Doğalgazın Hendek sürümü: hava tahminine göre günlük plan ve tasarruf deneyi. Kişisel veri içerdiği için depoda yok; aşağıdaki gibi üretilir |
| `elektrik.html` | 2027 yıllık 3.000 kWh sınırı (EPDK) ve son kaynak tarifesine geçiş tarihi |
| `su.html` | SASKİ kademeli su tarifesi (Konut‑2, 1 Aralık 2026) |
| `takvim.html` | MTV, emlak vergisi, sigorta, DASK ve muayene son günleri |
| `hatirlatici.vbs` | Windows için haftalık "sayacı oku" hatırlatması |

## Kullanım

Dosyaları indirip `ev.html`'i tarayıcıda açın. Kurulum gerekmez.

Hendek doğalgaz sayfasını üretmek için Python 3 gerekir:

```powershell
Copy-Item hendek_preset.example.json hendek_preset.json
python build.py .
```

`hendek_preset.json` içine son doğalgaz faturanızdaki okuma tarihini, endeksi, düzeltme katsayısını, ısıl değeri ve birim fiyatı yazın. Bu dosya ve üretilen `hendek.html` `.gitignore`'dadır.

Haftalık hatırlatma (pazar 20:00) için PowerShell'de:

```powershell
$act = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$PWD\hatirlatici.vbs`""
$trg = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At 20:00
Register-ScheduledTask -TaskName 'Hendek sayac hatirlatici' -Action $act -Trigger $trg -Settings (New-ScheduledTaskSettingsSet -StartWhenAvailable)
```

Sayfalar arasında özet paylaşımı, dosyaların aynı klasörden aynı tarayıcıyla (Edge veya Chrome) açılmasına dayanır.

## Veri kaynakları

- Doğalgaz limitleri: BOTAŞ aylık tüketim limitleri (Nisan 2026 tablosu; Kasım–Aralık 2026 için 30 Ekim 2026 güncellemesi), Kademeli Fiyat Uygulaması Esasları. Aralık ilçe istisnaları (30 Kasım 2026) bir dağıtım şirketinin tablosundan.
- Elektrik: EPDK Kurul Kararı 15005, Resmî Gazete 31.10.2026.
- Su: SASKİ 1 Aralık 2026 tarife listesi.
- Hava: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0); derece-gün MGM yöntemiyle.
- Takvim: 197 ve 1319 sayılı Kanunlar, GİB, TÜVTÜRK.

Limitler ve tarifeler değiştikçe elle güncellenmelidir: `limits.txt`, `limits_full.json`, `ilce_limits.json` ve sayfalardaki fiyat sabitleri, ardından `python build.py .`

## Uyarılar

Hesaplar tahmindir, resmî fatura değildir. Doğrulanmamış varsayımlar:

- **Doğalgaz:** Dönem tüketiminin günlere eşit dağıtıldığı ve okuma gününün hangi uçtan sayıldığı resmî metinde yazmıyor.
- **Su:** SASKİ'nin kademeyi her m³'e mi tüm tüketime mi uyguladığı belli değil; sayfada ikisi de seçilebilir.
- **Elektrik:** Günlük 8 kWh kademe sınırı ve birim fiyatlar haber kaynaklı.

Bu proje BOTAŞ, EPDK, SASKİ veya dağıtım şirketleriyle bağlantılı değildir.
