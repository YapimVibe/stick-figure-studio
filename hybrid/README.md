# Stick Figure Studio · Hybrid 3D

Gerçek Three.js / Remotion sahnesi içinde mevcut Stick Figure Studio karakterleri. İlk sürüm `StickScene.compile`, `plan.sample` ve `plan.draw` ile eski hareket, yüz, ayak ve el-nesne sürekliliğini doğrudan kullanır; yeni bir kinematik motor yazılmaz.

## Teknik sınır
Birbirine temas eden oyuncu ve tuttuğu nesneler ortak **2D temas düzleminde** bulunur; perspektif 3D kamera tarafından değiştirilir. Ortam, masalar, dekor, ışık, yer teması gölgeleri ve optik efektler gerçek 3D. Bu tasarım mektup/nesne teslimini pikselleri kaydırmadan muhafaza eder. Birbiriyle etkileşen oyuncuları serbest 3D rotasyon ve farklı derinliklerde hareket ettiren tam 3D bir iskelet **henüz yoktur**. Yeni hareket/dünya eklerken ortak katalogda arama zorunludur.

## Kullanım
Repo kökünden `npm run hybrid:setup` (ilk kurulum), `npm run hybrid:demo`, `npm run hybrid:new -- film-01`, `npm run hybrid:render -- film-01`. 720x1280 30 FPS varsayılan. Yerelde `angle-egl`, `HYBRID_GL` ile desteklenen başka backend. Uzun renderlar 180 karelik ardışık parçalar halinde tek GPU oturumuyla işlenir.

`projects/film-01/hybrid.json` içindeki `plan`, mevcut StickScene sahne API'siyle aynıdır. Kamera `cinematic` veya `flat`; `showCues` test etiketidir, yayın için false. `audioFile` isteğe bağlı proje içindeki yerel dosya adı (VoysLity V4 Turbo ile oluşturulmuş kayıt kullanılır). Otomatik yayın yoktur.

## Lisans
3D kaynak modülleri [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) MIT; `LICENSE-claude-animated-shorts` korunmuştur. 2D motor, bu reponun mevcut kendi kaynaklarıdır. Haricî referans görüntüsü/müziği ve özel API anahtarı taşınmamıştır.
