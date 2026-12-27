# Bölüm derleyicisi

## Ne eklendi

`scripts/lib/bolum/compiler.mjs` kısa bir beat sheet'i hibrit `SceneProps` biçimine çevirir. Beat sheet kadroyu, karakter preset/mood değerlerini, `walk`, `gag`, `take`, `give`, `place`, `inspect`, `expression` ve caption satırlarını taşır. Eşya adları `cable`, `phone`, `paper`, `spacecraft` gibi senaryo adlarından motorun mevcut `letter`, `vial`, `parcel` sınıflarına eşlenir.

Derleyici her satır için okuma hızına göre caption aralığı üretir. Punchline ve gag satırlarında yakın veya reaction planı, eşya temaslarında insert, iki oyunculu satırlarda two-shot, yürüyüşte wide plan seçilir. `lightingCues` ve `locationCues` yapılandırmada korunur. Mevcut renderer tek bir mekân ve ışık preset'i uyguladığı için bunlar entegrasyon bekleyen bölüm kesitleridir.

Beat sheet üretmek için:

```sh
node scripts/bolum-compile.mjs hybrid/bolumler/K16-01-sarj-istifa.beat.json projects/bolum-k16-01/config.json
cp projects/bolum-k16-01/config.json projects/bolum-k16-01/hybrid.json
flock /tmp/sfs-render.lock node scripts/hybrid-studio.mjs render bolum-k16-01
```

Örnek satır:

```json
{
  "duration": 2.8,
  "caption": "Kablo bir anda zıpladı.",
  "punchline": true,
  "actions": [{"action":"gag","motion":"jawDrop","actor":1}],
  "camera": {"type":"close"},
  "lighting": "night"
}
```

Kaynak beat sheet'ler `hybrid/bolumler/K16-01-sarj-istifa.beat.json` ve `hybrid/bolumler/K08-02-yuzme-bilmem.beat.json` dosyalarında. Derleyici sınamaları `node scripts/test-bolum-compiler.mjs` ile çalışır.

## Üretilen bölümler

- K16-01, 46.0 saniye, 1080×1920, sessiz caption video [hybrid.mp4](projects/bolum-k16-01/hybrid-out/20261226T225235/hybrid.mp4)
- K16-01 son görsel tur kontakt sayfası [qa-round2-contact-sheet.png](projects/bolum-k16-01/qa-round2-contact-sheet.png)
- K08-02, 49.8 saniye, 1080×1920, sessiz caption video [hybrid.mp4](projects/bolum-k08-02/hybrid-out/20261226T225620/hybrid.mp4)
- K08-02 ilk görsel tur kontakt sayfası [contact-sheet.png](projects/bolum-k08-02/qa-round1/contact-sheet.png)
- K08-02 son görsel tur kontakt sayfası [qa-round2-contact-sheet.png](projects/bolum-k08-02/qa-round2-contact-sheet.png)

İlk K16 turunda `surpriseJump` üst sınırdan kesilerek boş kare oluşturuyordu. Bölüm beat sheet'lerinde bu hareketi kadrajı bozmayan `jawDrop` ile değiştirdim ve yeniden render ettim. Son K16 kontakt sayfasında boş sahne kalmadı. K08 iki kontakt turunda da oyuncular, el hareketleri, envelope prop'u ve altyazılar okunaklı kaldı.

## Dürüst kalan eksikler

- Hibrit renderer şu anda beat içindeki `locationCues` ve `lightingCues` değerlerini uygulamıyor. İki bölüm tek `location.hybrid-workroom` setinde oynuyor. Bu nedenle K08-02 yüzme havuzu, Mars veya uzay aracını gerçek set olarak göstermiyor.
- `props-comic.js` içindeki özgün kablo, telefon, kâğıt ve roket çizimleri bu renderer katmanına bağlanmadı. Çıktıda temas için mevcut legacy envelope prop'u kullanılıyor. Eşya sahipliği ve el temasları okunuyor, nesne kimliği semantik olarak sınırlı.
- `StageLayer.ts` hâlâ `minY: -1320` kullanıyor. `surpriseJump` veya üstte şapka kullanan yeni bölümler için yaklaşık `-1650` yapılmalı. Bu iki bölümde boş kareyi önlemek için `surpriseJump` yerine `jawDrop` seçildi.
- Senaryolar sessiz caption olarak üretildi. TTS, ses efekti ve müzik eklenmedi.

## Entegrasyon istekleri

Sahne alanı için `hybrid/src/hybrid/StageLayer.ts` içinde şu tek satırlık değişiklik gerekli:

```diff
- this.bounds={minX:min-600,maxX:max+600,minY:-1320,maxY:180};
+ this.bounds={minX:min-600,maxX:max+600,minY:-1650,maxY:180};
```

`hybrid/src/hybrid/index.tsx` bölüm kesitlerini uygularken `props.locationCues` ve `props.lightingCues` dizilerinde zamana göre son girdiyi seçip `buildLocation` ve `LIGHTING_PRESETS` çağrılarına vermeli. Bu seçim planın `t` değerinden yapılmalı, böylece aynı episode içinde mekân ve ışık kesmesi mümkün olur.

Son olarak `StageLayer` içindeki legacy prop çizimi, `props` üzerindeki `comicItem` değerini `StickComicProps.draw` çağrısına iletecek bir hook almalı. Derleyici bu alanı senaryo kimliği olarak korumaya hazır, mevcut renderer ise eski envelope sınıflarına güvenli fallback kullanıyor.
