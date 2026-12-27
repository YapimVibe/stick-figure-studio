# Canlı eşya oyuncular

`object-actors.js` 14 canlı eşya ekler. Eşyalar insan oyuncularla **aynı** StickScene API'sini kullanır; bölüm derleyicisi ve hibrit çizim değişmeden çalışır.

`sarjAleti, yeniKablo, telefon, buzdolabi, calarSaat, corap, tostMakinesi, kumanda, televizyon, bavul, terlik, supurge, lamba, caydanlik`

İngilizce adlar da geçer (`charger, phone, fridge, clock, sock, toaster, remote, tv, suitcase…`).

## Kullanım

```js
actors:[
  {id:'kablo', x:-350, style:{character:'sarjAleti', mood:'kizgin', carry:'bavul'}},
  {id:'dolap', x:450, facing:-1, style:{character:'buzdolabi', mood:'really'}}
]
```

Bölüm dosyasında: `"cast":{"KABLO":{"character":"sarjAleti"}}`.

- Bütün ruh hâlleri, konuşma ağzı, yürüme, tutma/verme ve 16 gag çalışır.
- Ortak ayarlar: `color, accent, limb, shoes, size (.35–1.6), build, hat, talk`.
- `carry`: `'bavul'`, bir StickComicProps kimliği ya da `{item, hand:'L'|'R', size, color}`.
- Eşyaya özel (0–1): telefon `battery`, `crack`; buzdolabı `door`; televizyon `static`; lamba `lit`; süpürge `full`.
- Kendiliğinden tepkiler: şarj aleti kıvılcım atar, saatin zili çalar, ekmek fırlar, çaydanlık buhar çıkarır, lamba üzülünce söner, buzdolabının kapısı ağzı çok açılınca açılır.

## Kareler (`docs/gece/esya-karakter/`)

- `kadro.png`, `siluet.png`, `telefon-boyu.png`: tanınırlık
- `yuzler.png`, `ruh.png`, `konusma.png`: yüzler
- `hareket-1/2/3.png`, `serit.png`, `yuruyus.png`: hareket
- `tasima.png`: tutma ve taşıma
- `hibrit.png`: gerçek hibrit videodan 12 kare

Yeniden üretmek için:
`flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/object-sheet.cjs [klasör] [sayfa…]`

Test: `skills/stick-figure/engine/tools/check-objects.cjs` (`npm test` içinde).

## Başka alanlardan istekler

- **Hibrit `StageLayer.ts`:** `minY:-1320`, uzun eşyanın `surpriseJump` tepesini kesiyor; yaklaşık `-1650` gerekli.
- **Hibrit kamera:** insan başına göre kurulu; buzdolabı yakın planda yandan biraz kesiliyor.
- **`expressions.js`:** `cabalama`, `efor`, `zorlanma` adları ikinci bir takma ada (`exertion`) gidiyor ve hata veriyor. O zamana kadar `effort` kullanın.
- **Derleyici:** elde tutulan kablo nesnesi hâlâ zarf çiziliyor; oyuncu olarak kablo doğru.
- **K16-01 örneği:** kabloyu hâlâ insan oynuyor; `character:'sarjAleti'` yazılmalı.
- **`chars.js`:** `sil` siluet seçeneği eşyada insan gövdesi çiziyor.

## Eksikler

- Yüzler hep önden/çapraz; yan ve arka görünüş yok.
- Bavul toplama ve prize takılma hareketi yok.
- Geniş eşyalar 700 birim aralıkta sıkışıyor; `point` eli karşıdakine değebiliyor. 850+ bırakın.
- `stompAngry` sırasında yakın kol bazı gövdelerin alt köşesini örtüyor.
- Yeni kablo ilk bakışta en zor tanınan eşya. Saatin bıyık ibreleri sakin ağzı biraz kapatıyor.
- Tasarımlar kullanıcı onayı bekliyor.
