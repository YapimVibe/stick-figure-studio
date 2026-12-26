# Ortak varlık kütüphanesi · tek kaynak

`catalog.json` 2D ve yeni 3D/hibrid varlıkların gerçek kaynak dosyasına, API adına, kalite durumuna, lisansına, sürümüne ve kelimelerine işaret eder. Aynı asset’i kopyalayıp ikinci bir hareket motoru yaratmaz.

## Üretim öncesi

1. Sahne ihtiyacını mekân, karakter, hareket, nesne, malzeme ve efekt olarak ayır.
2. `npm run assets:find -- yürüyüş`, `npm run assets:find -- ofis`, `npm run assets:find -- mektup`, `npm run assets:find -- masa` ile ara. Türkçe/İngilizce eşanlamlılarını dene.
3. Mevcut kaliteli varlığı **yeniden çizme; doğrudan çağır**. Yalnız uygunsuzsa varyant üret. `prototype` bir tasarımın çalıştığı ancak kullanıcı kalite onayı almadığı, `reference-tested` gerçek örnekte test edildiği, `approved` kullanıcı tarafından onaylandığı anlamına gelir. Hanoi denemesi görsel yetersizlik geri bildirimi aldı, prototipler otomatik olarak onaylanmış sayılmaz.
4. Yeni varlığı ortak, parametreli bir fonksiyon olarak yaz; sahneye özel zaman çizgisini projede tut. Kaynağı ve yeni sürümü katalogla. `reuseReview` içinde mevcut aramayı ve neden yeni varlık gerektiğini yaz. `npm run assets:add -- yeni.json`, `npm run assets:check` ile tek kaynakta kaydet.
5. Aynı objenin yeni görünümünü, eski üretimleri bozmadan yeni varyant/sürüm olarak ekle. Render QA ve temas testlerini yap.

## Çalışan girişler

- `hybrid/src/library/index.ts`: orijinal Claude Animated Shorts'un gerçek Three.js dünyası, dokuları, çizgileri ve önceki Hanoi varlıkları.
- `hybrid/src/hybrid/room.ts`: yeni 3D teslim odası, temas yüksekliğine eşlenmiş masa, kitap ve saksı fabrikaları.
- `hybrid/src/generated/legacy.mjs`: kaynak 2D motorundan otomatik üretilen, Git dışında tutulan bağlayıcı. Eski motoru değiştirmeden kullanır.
- `hybrid/src/hybrid/StageLayer.ts`: eski karakter ve eldeki eşyaları aynı 3D temas düzlemine bindirir. 2D ve 3D yer koordinatı aynı ölçekle hesaplanır.
- `npm run hybrid:new -- film-01`, `npm run hybrid:render -- film-01`: yeni bağımsız hikâyeler için.

`assets:add` için bir kayıt örneği:
```json
{"id":"prop.hybrid-example-v2","category":"prop","name":"Yeni nesne","source":"hybrid/src/hybrid/room.ts","api":"createBookStack","tags":["örnek","nesne"],"quality":"prototype","license":"MIT","engine":"hybrid","version":"1.0.0","reuseReview":"assets:find — mevcut kitap ve masa kontrol edildi; yeni varyant gerekti.","notes":"Yeni varyantın açıklaması."}
```

Kişisel ses API anahtarları, hesap bilgileri, indirilen sesler ve haricî referans görselleri kütüphane veya Git'e girmez.
