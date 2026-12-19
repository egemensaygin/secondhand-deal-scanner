# Secondhand Deal Scanner

Desteklenen ikinci el moda platformlarında masaüstü ve mobil tarayıcı deneyimini iyileştiren; sayfa/ürün sınırlarını kaldıran, gerçek indirimleri analiz eden ve gelişmiş fırsat filtreleri sunan **bağımsız ve resmi olmayan (unofficial)** Chrome / Edge / Firefox / Opera / Safari (Manifest V3 & Userscript) eklentisi.

![Secondhand Deal Scanner Masaüstü ve Mobil Görünüm](docs/images/preview-desktop-mobile.svg)

## Kurulum

### 1. Greasy Fork (Tüm Cihazlar — Önerilen & Anında Kurulum)

#### Masaüstü (Chrome / Edge / Opera / Brave / Firefox)
1. Tarayıcınızda kullanıcı betiği yöneticisi yoksa önce **[Tampermonkey](https://www.tampermonkey.net/)** (veya **Violentmonkey**) eklentisini tarayıcınıza kurun.
2. *(Chrome / Opera / Edge için)* Tarayıcı uzantıları (`chrome://extensions` veya `opera://extensions`) sayfasından Tampermonkey → **Ayrıntılar** içine girip **"Kullanıcı komut dosyalarına izin ver"** seçeneğini açın.
3. **[Greasy Fork Sayfası (Secondhand Deal Scanner)](https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial)** üzerinden **"Bu scripti kur"** butonuna tıklayın ve açılan ekranda **Yükle** deyin.

![Masaüstü 3 Adımda Kurulum Rehberi](docs/images/install-pc.svg)

#### iOS (iPhone / iPad — Safari)
1. App Store'dan ücretsiz **[Userscripts](https://apps.apple.com/app/userscripts/id1463298887)** uygulamasını indirin.
2. iPhone **Ayarlar → Uygulamalar → Safari → Uzantılar → Userscripts** yolunu izleyip uzantıyı açın ve `dolap.com` (veya Tüm Web Siteleri) için **İzin Ver** seçeneğini seçin.
3. Safari'de **[Greasy Fork sayfamızı](https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial)** açıp **"Bu scripti kur"** butonuna dokunun.
4. Açılan kod sayfasında adres çubuğunun solundaki **aA / Uzantılar** menüsünden **Userscripts**'e dokunun ve **"Tap to install"** çubuğuna tıklayın.
5. **Güncelleme Bildirimi & Otomatik Güncelleme:** Yeni sürüm çıktığında eklenti üst barında otomatik olarak **`v2.x Güncelle`** butonu belirir; o zaman Safari içinde **Userscripts** penceresini açıp sol üstteki **bulut indirme** ikonuna dokunarak tek tıkla güncelleyebilirsiniz. *(Arka planda tam otomatik güncelleme isterseniz App Store'daki ücretsiz **[Stay – Userscript Manager](https://apps.apple.com/app/stay-for-safari/id1591620171)** uzantısını da kullanabilirsiniz.)*

![iOS Safari 4 Adımda Kurulum ve Güncelleme Rehberi](docs/images/install-ios.svg)

#### Android (Firefox Mobile / Edge Mobile)
1. Google Play'den **Firefox** (veya eklenti destekli **Microsoft Edge**) tarayıcısını kurun ve tarayıcı eklentilerinden **Tampermonkey** / **Violentmonkey** uzantısını ekleyin.
2. **[Greasy Fork sayfamızı](https://greasyfork.org/tr/scripts/611070-secondhand-deal-scanner-unofficial)** açıp **"Bu scripti kur"** → **Yükle** adımlarını tamamlayın.

---

### 2. Tarayıcı Mağazaları & Hazır İndirmeler (Releases)
- **GitHub Releases (ZIP & Userscript):** [En Güncel Sürüm](https://github.com/egemensaygin/secondhand-deal-scanner/releases/latest)
- **Firefox Add-ons (AMO) & Opera Add-ons:** İnceleme/moderasyon sürecindedir; onaylandığında doğrudan mağaza üzerinden kurulabilecektir.

### 3. Geliştirici Modu (Manuel ZIP Kurulumu — PC)
1. [Releases](https://github.com/egemensaygin/secondhand-deal-scanner/releases/latest) sayfasından güncel `.zip` paketini indirip bir klasöre çıkartın (veya `git clone https://github.com/egemensaygin/secondhand-deal-scanner.git`).
2. Tarayıcınızda `chrome://extensions/` (Edge için `edge://extensions/`, Opera için `opera://extensions/`) adresine gidin.
3. Sağ üst köşeden **Geliştirici modu (Developer mode)** anahtarını açın.
4. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıklayın ve proje klasörünü seçin.
5. Desteklenen siteyi açtığınızda sağ alt köşede **Fırsat Tarayıcı** butonu görünecektir. *(Güncellemek için `git pull` sonrası eklenti kartındaki **Yenile** ikonuna basmanız yeterlidir.)*

## Öne Çıkan Özellikler

- **Monokrom Editoryal Tasarım & Mobil Deneyim:** Masaüstünde geniş çok sütunlu kontrol paneli, mobilde (iOS/Android) kaydırmayla daralan üst bar, açılır filtre çekmecesi (`Filtre`), tek tıkla kaldırılabilir aktif filtre çipleri ve tam ekran yakınlaştırılabilir fotoğraf galerisi.
- **Genişletilmiş, İptal Edilebilir & Dilimli Tarama:** Varsayılan ürün/sayfa sınırlarını aşmak için çoklu sayfa tarama (`Ara (60)` / `Tara (300)` / `Derin Tara (1000)`), anında ağ iptali (`Durdur`) ve otomatik fiyat dilimleme (`Fiyat Dilimli`).
- **Gerçek İndirim & Fırsat Analizi:** "Çok Al Az Öde" kampanya etiketlerini gerçek fiyat düşüşlerinden ayırır; sembolik/temsili ilanları dışlayarak medyan fiyata göre **Piyasa Altı Fırsat Skoru** hesaplar.
- **Şüpheli İlan, Pasif Satıcı & Kara Liste:** Başlık veya açıklamada platform dışı iletişim (WhatsApp, IBAN, elden teslim, kapıda ödeme vb.) içeren ilanları ve tatilde/pasif satıcıları Türkçe karakter duyarlı analizle tespit eder; istenmeyen satıcıları kalıcı olarak gizler.
- **Dinamik, Çoklu Kelime & Kayıtlı Filtreler:** Çekilen ilanlardan otomatik Marka, Renk ve Beden filtreleri üretir; çoklu kelime (`VE`) ve `|` (`VEYA`) metin filtrelerini destekler; kayıtlı aramaları JSON olarak yedeklemenizi sağlar.
- **Sıralanabilir Tablo Görünümü & ISO QR Kod:** Kart görünümü ile sütun başlığından sıralanabilen karşılaştırma tablosu (`Tablo`) arasında geçiş yapabilir, detay penceresindeki sıfır bağımlılıklı QR kod ile ilanı anında mobil uygulamada açabilirsiniz.
- **Kalıcı Favoriler (`Favoriler`) & Fiyat Düşüşü Takibi:** Kaydettiğiniz ilanların ilk fiyatını saklar; sonraki taramalarda veya canlı alarmda fiyatı düşen ürünleri **`Düştü (...)`** rozetiyle vurgular.
- **Canlı İlan Alarmı & CSV Dışa Aktarım:** Seçili aramayı 60 saniyede bir kontrol ederek yeni ilanlarda bildirim gönderir; filtrelenmiş sonuçları tek tıkla CSV olarak indirir.

## Proje Yapısı

```text
├── manifest.json             # Manifest V3 yapılandırması (Chrome/Edge/Firefox/Opera)
├── content.js                # Ana giriş noktası, SPA URL takibi ve olay yönetimi
├── src/
│   ├── api.js                # AbortController destekli istekler ve adaptif 429 koruması
│   ├── analyzer.js           # Türkçe duyarlı indirim, medyan fırsat skoru ve ilan analizi
│   ├── storage.js            # Kota güvenli favoriler, kara liste, kayıtlı aramalar ve yedek
│   ├── qrcode.js             # Sıfır bağımlılıklı ISO V1-V6 SVG QR kod üreticisi
│   ├── ui.js                 # Monokrom DOM render, aktif filtre çipleri, tablo/kart ve modal
│   └── styles.css            # İzole edilmiş masaüstü ve mobil responsive arayüz stilleri
├── scripts/
│   ├── build-zip.ps1         # Mağaza uyumlu (POSIX /) ZIP paketleyici
│   └── build-userscript.js   # Greasy Fork uyumlu saf UTF-8 .user.js üretici
└── tests/
    ├── analyzer.test.js      # Fiyat, Türkçe metin, medyan skor ve filtre birim testleri
    └── storage-qr.test.js    # Depolama kotası, yedekleme ve V1-V6 QR birim testleri
```

## Sorumluluk Reddi (Disclaimer)

Bu proje kişisel verimlilik ve eğitim amaçlı geliştirilmiş **bağımsız, resmi olmayan** bir tarayıcı eklentisidir. Herhangi bir e-ticaret veya ikinci el platformu ile resmi bir bağı, ortaklığı veya onayı bulunmamaktadır. Tüm ticari markalar ilgili hak sahiplerine aittir. Eklenti hiçbir kullanıcı verisini harici sunuculara göndermez; tüm veriler yalnızca tarayıcınızın yerel depolamasında (`localStorage`) tutulur.

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.
