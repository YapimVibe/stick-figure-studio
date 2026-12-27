# Yaratık oyuncular

`creature-actors.js` 14 komedi yaratığı ekler. İnsan ve canlı eşya ile **aynı** StickScene API'sini kullanır.

`kedi, kopek, guvercin, keci, balik, cin, uzayliStajyer, hayalet, magaraBaba, magaraAnne, magaraCocuk, bebek, robot, yatakAltiCanavar`

Kimlikler ve takma adlar (`cat, dog, köpek, pigeon, goat, fish, genie, alien, ghost, baby, monster…`) değişmedi.

## İkinci sürümde ne değişti

İlk sürüm reddedildi: hepsi yüzü olan aynı yuvarlak kutuydu. Hepsi baştan çizildi; ölçüt, telefon boyunda yalnız siluetten tanınmak.

- **Köpek, keçi:** gerçekten dört ayak üstünde durur ve yürür. El gerekince (gag, tutma, bavul) arka ayağa kalkar.
- **Güvercin:** küçük, yuvarlak; kanadı katlı durur, gag'da açılır. **Balık:** yandan balık gövdesi, kuyruk, yüzgeç.
- **Cin:** sarık, yelek, lambaya bağlı duman kuyruk. **Hayalet:** kıvrık kuyruklu çarşaf.
- **Mağara ailesi:** insan iskeletinde kürklü çöp adamlar. Baba geniş ve sopalı, anne ince uzun, çocuk küçük.

## Kullanım

```js
actors:[
  {id:'kedi', x:-400, style:{character:'kedi', mood:'kizgin', carry:'bavul'}},
  {id:'kopek', x:450, facing:-1, style:{character:'dog', mood:'mutlu'}}
]
```

Bölüm dosyasında: `"cast":{"KEDI":{"character":"kedi"}}`.

- Bütün ruh hâlleri, konuşma ağzı, yürüme, tutma/verme ve 16 gag çalışır.
- Ortak ayarlar: `color, accent, limb, shoes, size (.35–1.6), build, hat, talk, carry`.
- `stand:true`: köpek ve keçi hep iki ayak üstünde kalır.
- `sil`: artık yaratığın kendi siluetini çizer.
- Köpek ve keçi uzundur; yanlarındaki oyuncuyla 850+ ara bırakın.

## Kareler (`docs/gece/yaratik/`)

- `kadro.png`, `siluet.png`, `siluet-telefon.png`, `telefon-boyu.png`: tanınırlık
- `yuzler.png`, `ruh.png`, `konusma.png`: yüzler
- `hareket-1.png`, `hareket-2.png`, `serit.png`, `yuruyus.png`: hareket
- `tasima.png`: tutma ve taşıma

Yeniden üretmek için:
`flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/creature-sheet.cjs [klasör] [sayfa…]`

Test: `skills/stick-figure/engine/tools/check-creatures.cjs` (`npm test` içinde). Siluet benzerliği, kavrama, taban ve pati kayması, zemine batma, kare arası sıçrama ölçülür.

## Koordinatöre

- `wardrobe.js` içine kanca gerekmez; dosya `chars.js` sonrasında `drawStick`'i sarar.
- Hibrit videoda görünmeleri için `build-hybrid-runtime.mjs` çalıştırılmalı. `hybrid/**` değişmedi.
- `wardrobe.js` yatan gövdede eli `lie > .35` anında birden sabitliyor. Kısa kollu insanlarda (`build:'child'`, slipFall) el tek karede yaklaşık 290 birim sıçrıyor. Mağara ailesinde bu yumuşatıldı, insanlarda duruyor.

## Eksikler

- Mağara ailesi dışındakilerin yan ve arka görünüşü yok; yüz hep çapraz.
- En zayıf siluetler: mağara çocuğu (mantara benziyor) ve düşerken hayalet.
- Dört ayaktaki köpeğin burnu, `walk meet` sonunda karşısındakine değiyor; sonra kalkıp eşyayı alıyor.
- Balık ağlarken yüzgeçleri yüzünü örtüyor. Köpek ve keçide de bazı gag'larda kol yüzün önünden geçiyor.
- Kedi ve canavarın yakın omzunda hafif bir renk lekesi görünüyor. Keçi ve güvercinin gözleri küçük.
- Tasarımlar kullanıcı onayı bekliyor.
