# Secondhand Deal Scanner

Desteklenen ikinci el moda platformlarında masaüstü tarayıcı deneyimini iyileştiren; sayfa/ürün sınırlarını kaldıran, gerçek indirimleri analiz eden ve gelişmiş fırsat filtreleri sunan **bağımsız ve resmi olmayan (unofficial)** Chrome / Edge / Firefox (Manifest V3) tarayıcı eklentisi.

## Kurulum

### 1. Greasy Fork (Tüm Tarayıcılar — Önerilen & Anında Kurulum)
Chrome, Edge, Firefox, Opera, Brave ve Safari kullanıcıları şu 3 adımla anında kurabilir:
1. Tarayıcınızda kullanıcı betiği yöneticisi yoksa önce **[Tampermonkey](https://www.tampermonkey.net/)** (veya **Violentmonkey**) eklentisini tarayıcınıza kurun.
2. *(Chrome / Opera / Edge için)* Tarayıcı uzantıları (`chrome://extensions` veya `opera://extensions`) sayfasından Tampermonkey → **Ayrıntılar** içine girip **"Kullanıcı komut dosyalarına izin ver"** seçeneğini açın.
3. **[Greasy Fork Sayfası (Secondhand Deal Scanner)](https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial)** üzerinden **"Bu scripti kur"** butonuna tıklayın ve açılan ekranda **Yükle** deyin.

#### iOS (iPhone / iPad — Safari) Kurulumu
1. App Store'dan ücretsiz **[Userscripts](https://apps.apple.com/app/userscripts/id1463298887)** uygulamasını indirin.
2. iPhone **Ayarlar → Uygulamalar → Safari → Uzantılar → Userscripts** yolunu izleyip uzantıyı açın ve `dolap.com` (veya Tüm Web Siteleri) için **İzin Ver** seçeneğini seçin.
3. Safari'de **[Greasy Fork sayfamızı](https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial)** açıp **"Bu scripti kur"** butonuna dokunun.
4. Açılan kod sayfasında adres çubuğunun solundaki **≡ / aA (veya Yapboz)** menüsünden **Userscripts**'e dokunun ve yeşil **"Tap to install"** çubuğuna tıklayın.
5. **Güncelleme:** Yeni sürüm çıktığında Safari içinde **Userscripts** penceresini açıp sol üstteki **bulut indirme (☁️↓)** ikonuna dokunarak güncellemeleri kontrol edip yükleyebilirsiniz.

### 2. Tarayıcı Mağazaları & Releases
- **GitHub Releases:** [v1.4.0 Sürümü](https://github.com/egemensaygin/secondhand-deal-scanner/releases/tag/v1.4.0)
- **Firefox Add-ons (AMO) & Opera Add-ons:** İnceleme/moderasyon sürecindedir; onaylandığında doğrudan mağaza üzerinden kurulabilecektir.

### 3. Geliştirici Modu (Manuel Kurulum)

#### Chrome / Edge / Brave / Opera (Chromium)
1. Bu depoyu indirin (`Code` → `Download ZIP` veya `git clone https://github.com/egemensaygin/secondhand-deal-scanner.git`).
2. Tarayıcınızda `chrome://extensions/` (Edge için `edge://extensions/`) adresine gidin.
3. Sağ üst köşeden **Geliştirici modu (Developer mode)** anahtarını açın.
4. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıklayın ve proje klasörünü seçin.
5. Desteklenen siteyi açtığınızda sağ alt köşede **🛍️ Fırsat Tarayıcı** butonu görünecektir.

#### Güncelleme
Depoyu güncelledikten (`git pull`) sonra `chrome://extensions/` sayfasında eklenti kartındaki **Yenile (↻)** ikonuna tıklamanız ve açık sekmeyi yenilemeniz (`F5`) yeterlidir.

## Öne Çıkan Özellikler

- **Genişletilmiş & Dilimli Tarama:** Tek sorgudaki varsayılan ürün/sayfa sınırlarını aşmak için çoklu sayfa tarama (`300` / `1500` ürün) ve otomatik fiyat dilimleme (`🔪 Dilimli Tara`).
- **Gerçek İndirim & Fırsat Analizi:** "Çok Al Az Öde" gibi kampanya etiketlerini gerçek fiyat düşüşlerinden ayırır; çekilen ürünlerin medyan fiyatına göre **Piyasa Altı Fırsat Skoru** hesaplar.
- **Şüpheli İlan & Satıcı Kara Listesi:** Başlık veya açıklamada platform dışı iletişim (WhatsApp, IBAN, elden teslim vb.) içeren ilanları işaretler ve tek tıkla gizler; istenmeyen satıcıları kalıcı olarak kara listeye alır.
- **Dinamik & Kayıtlı Filtreler:** Çekilen ilanlardan otomatik Marka, Renk ve Beden filtreleri üretir; sık kullandığınız arama + filtre kombinasyonlarını tek tıkla kaydedip geri yüklemenizi sağlar.
- **Tablo Görünümü & QR Kod:** Kart görünümü ile kompakt karşılaştırma tablosu arasında geçiş yapabilir, önizleme penceresindeki sıfır bağımlılıklı QR kod ile ilanı anında mobil uygulamada açabilirsiniz.
- **Kalıcı Favori Arşivi & Fiyat Düşüşü Takibi:** Kaydettiğiniz ürünlerin fiyatını saklar; sonraki taramalarda fiyatı düşen ürünleri `📉 Düştü` rozetiyle vurgular.
- **Canlı İlan Alarmı & CSV Dışa Aktarım:** Seçili aramayı 60 saniyede bir kontrol ederek yeni ilanlarda masaüstü bildirimi gönderir; filtrelenmiş sonuçları tek tıkla CSV olarak indirir.

## Proje Yapısı

```text
├── manifest.json      # Manifest V3 yapılandırması (Chrome/Edge/Firefox uyumlu)
├── content.js         # Ana giriş noktası, SPA URL takibi ve olay yönetimi
└── src/
    ├── api.js         # İstek yönetimi ve adaptif 429 hız limiti koruması
    ├── analyzer.js    # İndirim, medyan fırsat skoru ve şüpheli ilan analizi
    ├── storage.js     # Kalıcı favori arşivi, kara liste ve kayıtlı aramalar
    ├── qrcode.js      # Sıfır bağımlılıklı (zero-dependency) SVG QR kod üreticisi
    ├── ui.js          # Artımlı DOM render, tablo/kart görünümü ve önizleme modalı
    └── styles.css     # Arayüz stilleri
```

## Sorumluluk Reddi (Disclaimer)

Bu proje kişisel verimlilik ve eğitim amaçlı geliştirilmiş **bağımsız, resmi olmayan** bir tarayıcı eklentisidir. Herhangi bir e-ticaret veya ikinci el platformu ile resmi bir bağı, ortaklığı veya onayı bulunmamaktadır. Tüm ticari markalar ilgili hak sahiplerine aittir. Eklenti hiçbir kullanıcı verisini harici sunuculara göndermez; tüm veriler yalnızca tarayıcınızın yerel depolamasında (`localStorage`) tutulur.

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.
