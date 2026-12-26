# Stick Figure Studio

Çöp adam hikâyeleri için düzenlenebilir sahneler, karakter hareketleri ve nesne fiziği. Tarayıcıda prova yap, sahneyi JavaScript ile düzenle ve 1080 × 1920 çözünürlükte, saniyede 30 karelik MP4 üret.

[Motor ve galeri ZIP](https://github.com/YapimVibe/stick-figure-studio/releases/download/v1.0.0/stick-figure-studio.zip) · [20 prova videosu](https://github.com/YapimVibe/stick-figure-studio/releases/download/v1.0.0/provalar-mp4.zip) · [Gece Nöbeti MP4](https://github.com/YapimVibe/stick-figure-studio/releases/download/v1.0.0/gece-sahne.mp4)

<img src="assets/gece.jpg" width="24%" alt="Feneri kaldırma"> <img src="assets/temas.jpg" width="24%" alt="Domino fiziği"> <img src="assets/orman.jpg" width="24%" alt="Ormanda tökezleme"> <img src="assets/ring.jpg" width="24%" alt="Ringde gard">

## Geliştirme sürümü

[Kesintisiz sahne kılavuzunda](skills/stick-figure/scenes.md) Dots için çalışan bir mektup teslimi örneği var. Karakterler yürürken konuşabilir, nesneyi elden ele geçirebilir ve birbirinden bağımsız hareketlere devam edebilir. Masa üzerindeki işaretler ve eşyalar yerinde kalır.

Yeni projelerde [20 kanal için hareketler](skills/stick-figure/channels.md) hazır. Kanal kodu, o plana uygun hareketleri ve renkleri seçer. Örneğin K03 kasa çarkını çevirir, K08 hatayı kalemle işaretler, K19 beş karakterin konuşma sırasını yönetir.

Güncel çalışma kopyasındaki `index.html` dosyasını aç. **Tezgâh** provasında karakter masadan aldığı nesneyi inceleyip geri bırakır. **Teslimat** provasında nesneyi yürüyerek ikinci karaktere götürür. Mektup, iksir şişesi veya hediye paketi seçebilir, adım sayısını, ağırlığı, yönü ve kamerayı değiştirebilirsin. Yukarıdaki ZIP bağlantıları önceki 1.0.0 sürümüne aittir.

## Dots ile başla

Dosya ve terminal erişimi olan Dots oturumuna aşağıdaki metni gönder.

> https://github.com/YapimVibe/stick-figure-studio reposunu klonla. AGENTS.md ve skills/stick-figure/SKILL.md dosyalarını oku. Node.js, npm ve FFmpeg kurulumunu kontrol et. Repo kökünde `npm run setup` ve ardından `npm run demo` çalıştır. Oluşan projects/demo/demo.mp4 dosyasını kontrol edip bana göster. Sonraki videolarımda bu motoru kullan.

## Kurulumsuz izle

Motor ve galeri ZIP dosyasını tamamen çıkart. Kök klasördeki **index.html** dosyasını tarayıcıda aç. Dosyalar bir arada kaldığı sürece internet gerekmez. Gece Nöbeti'nde boşlukla duraklatıp ok tuşlarıyla kare kare ilerleyebilirsin.

| Prova | İçerik |
| --- | --- |
| [Teslimat](hareket-prova/teslim/) | Yükle yürüme, karşılıklı kavrama ve el değiştirme |
| [Tezgâh](hareket-prova/tezgah/) | Yürüyüşten duruşa geçiş, uzanma, ağırlık ve kavrama |
| [Gece Nöbeti](hareket-prova/gece/) | Kansız bıçaklanma ve ölüm canlandırması, düello, duvara çarpma, merdivenden düşme, fener, hava efektleri ve diyalog |
| [İskele](hareket-prova/iskele/) | Koşuya geçiş, tekne, serbest düşüş ve kalabalık |
| [Zincirleme](hareket-prova/temas/) | Katı cisimlerin çarpışması ve zincirleme tepkiler |
| [Hangar 07](hareket-prova/atolye/) | Otomobil, uçak, masa, lamba ve silahlarla sahne etkileşimleri |
| [Dağ parkuru](hareket-prova/parkur/) | Tekme, sürünme, merdiven ve dönüş |
| [Ring](hareket-prova/ring/) | Gard, blok, ayak hareketleri ve karşı vuruş |
| [İstasyon](hareket-prova/istasyon/) | Oturma ve günlük hareketler |
| [Orman](hareket-prova/orman/) | Tökezleme, toparlanma ve sıçrama |
| [Oyunculuk](hareket-prova/oyunculuk/) | Yazı yazma, kavrama, dövüş ve yüz ifadeleri |
| [Sahil](hareket-prova/) | Yürüme ve koşu |

## Hibrit 3D üretim ve ortak varlık kütüphanesi

Eski Canvas hareket, mimik, ayak ve el-nesne temas sistemini koruyan bağımsız Three.js + Remotion üretim yolu eklendi. Eski `npm run new` ve `npm run render` komutları aynen çalışmaya devam eder. Hibrit sürüm mevcut `StickScene` planını gerçek 3D ortam, masa, ışık ve kamera içinde çalıştırır.

```bash
npm run hybrid:setup
npm run hybrid:demo
npm run hybrid:new -- film-01
npm run hybrid:render -- film-01
npm run hybrid:test
npm run assets:find -- mektup
npm run assets:check
```

Yeni varlık üretmeden önce [ortak katalogda](asset-library/README.md) ara; varsa yeniden kullan. Yeni mekân, karakter, hareket, eşya, doku veya efekti sonra kataloğa kaydet. [Hibrit teknik rehber](hybrid/README.md) şu anki 2D temas düzlemi sınırını, dosya formatını ve kalite kontrolünü açıklar.

## Kendi videonu üret

Node.js 20+ ve npm kurulu olmalı. MP4 için FFmpeg'in `libx264` desteğiyle terminalden çalışması gerekir. İlk kurulumda internet bağlantısı kullanılır.

```bash
git clone https://github.com/YapimVibe/stick-figure-studio.git
cd stick-figure-studio
npm run setup
npm run demo
npm run new -- ilk-film
```

`projects/ilk-film/web/scene.js` dosyasında süreleri ve hareketleri düzenle. Aynı klasördeki `index.html` ile önizle. Her yeni proje kendi motor kopyasını kullanır. Eski projeler güncelleme aldığında otomatik değişmez.

```bash
npm run render -- ilk-film
```

Çıktı **projects/ilk-film/ilk-film.mp4** olur. Aynı isimle yeniden render aldığında video yenilenir. Projeler Git dışında kalır.

- `npm run smoke` galeriyi çevrimdışı sınar. `npm test` ayrıca hareket, fizik, mimik ve kamera testlerini çalıştırır.
- Sistem Chrome'unu kullanmak için `CHROME` ortam değişkenine tam yolu ver. Linux'ta Chromium sistem kitaplıkları eksikse Playwright'ın bildirdiği bağımlılıkları kur.
- [Hareket kılavuzu](skills/stick-figure/SKILL.md), [mimikler](Stick-Figure-Director-Rig/README.md) ve [yayın kontrolü](Stick-Figure-Production-QA/README.md) ayrıntıları içerir.
- Demo ve yeni sahneler sessizdir. İsteğe bağlı İngilizce anlatım şablonu Bash ve Python 3.10–3.13 kullanır. `bash kit/setup.sh --voice` yaklaşık 1 GB model indirir. Temel kullanım için API anahtarı gerekmez.

## Kaynak ve lisans

Bu bağımsız repo Artem Novitckii'nin [claude-animation-skills projesindeki stick-figure şablonunu](https://github.com/artemnovitckii/claude-animation-skills/tree/e225238a715e5533c0c8f1579eb159a2b849760a/skills/stick-figure) temel alır. Orijinal [MIT lisansı](LICENSE) korunmuştur. Hareketler, yönetmen rig'i, fizik modülleri, prova galerisi ve proje komutları bu sürümde bir araya getirildi.

[Matter.js](skills/stick-figure/engine/template/web/vendor/matter.LICENSE) MIT lisanslıdır. [Poppins](skills/stick-figure/engine/template/web/fonts/OFL-poppins.txt) ve [Lora](skills/stick-figure/engine/template/web/fonts/OFL-lora.txt) SIL Open Font License ile dağıtılır.
