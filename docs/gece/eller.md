# El teslimi

İnce parmak çubuklarından oluşan iskelet el kaldırıldı. Bütün insan, eşya ve yaratık elleri artık tek parça dolgun eldiven siluetiyle çizilir: 3 parmak + başparmak, kolla aynı kalınlıkta çizgi, az iç çizgi. Temas noktası her pozda eski yerinde.

## Kullanım

```js
// Oyuncu stilinde
{character:'patron', handPose:{R:'thumbUp'}}   // onay işareti
{character:'patron', gloves:'#e8b23a'}         // eldiven rengi
// Doğrudan çizim: orijin temas noktası, parmaklar yukarı (−y)
StickHands.pose(ctx,'point',{skin:'#ffe0cc'});
```

Pozlar: `relaxed open flat fist point thumbUp grip pinch face`. Türkçe adlar: `rahat acik duz yumruk isaret onay tut cimdik yuz`. Poz verilmezse el, hareketin kendi `grip` değerinden açılıp kapanır. Eski sahnelerde değişiklik gerekmez.

## Birleştirilen yerler

Ortak kod `lib.js` sonundaki `StickHands`. Bunu kullananlar: `chars`, `views`, `wardrobe`, `object-actors`, `creature-actors`, `drama-art`, `sequence`, `social-art`, `cast`, `performance`, `acting-props`, `stage-scene`, `interactions`.

- Meslek karakterlerinin yuvarlak top elleri gerçek ele dönüştü. Gazete, çanta, tepsi, saz, kaykay ve balon gibi eşyaların tutuşu ayrı ayrı ayarlandı.
- El rengi karakterden gelir. İtfaiyeci, astronot ve hırsızın eldiven rengi ayrıdır.
- Pati, toynak, pençe ve robot kıskacı değişmedi.

## Üç tur

1. İskelet görüntüsü gitti. Boştaki parmaklar fazla açıktı, çimdik okunmuyordu, uzak el fazla griydi, el gazeteyi ve ayıcığı kapatıyordu.
2. Bunlar düzeldi. Kalem tutan çimdik uca bakmıyordu, yarı kapalı yumrukta başıboş çizgiler vardı.
3. Bunlar da düzeldi. Ön, yan ve arka görünüm büyük kesitte okunuyor. Telefon boyunda işaret, el sallama, yumruk ve yüze kapanan el ayırt ediliyor.

## Kareler (`docs/gece/eller/`)

- `karsilastirma.jpg`, `karsilastirma-telefon.jpg`: önce/sonra.
- `tur3-pozlar.jpg`, `tur3-acilar.jpg`: poz seti ve üç görünüm.
- `tur3-esya.jpg`, `tur3-jest.jpg`, `tur3-etkilesim.jpg`, `tur3-sahne.jpg`, `tur3-canli.jpg`: kullanım.
- Yeniden üretim: `flock /tmp/sfs-render.lock node docs/gece/eller/kontakt.cjs son [sayfa]`

`once-*` HEAD sürümünden, `tur1-*` ve `tur2-*` ara turlardandır.

## Testler

- `npm run hybrid:test` geçti.
- `npm test` **geçmiyor**: 33 dosyadan 3'ü kalıyor (`check-gags`, `check-creatures`, `check-objects`). Neden, `gag-motions.js` içinde süren yeni hareket işi: hareket listesi testteki listeyle uyuşmuyor, `sneezeLaunch` ve `robotDance` süreklilik sınırını aşıyor.
- Ayırma denemesi: yeni eller + HEAD hareketleri 33/33 geçti. Eski eller + yeni hareketler aynı 3 testte, süreklilik testlerinde aynı sayılarla kaldı.
- Test dosyalarına dokunulmadı.

## Kalanlar

- `gag-motions.js` hâlâ kendi krem renkli `fist` çizimini kullanıyor (bayrak, halter, süpürge gitar vb.). O dosya başka ajanda olduğu için dokunulmadı. `StickHands.draw(c,{grip:1,skin})` çağrısına çevrilmeli.
- Yan görünümde yukarı kalkan el başın arkasında kalabiliyor. Bu eski çizim sırası, el çizimi değil.
- `thumbUp` pozunda başparmak kola diktir. Kol yukarı uzanırsa başparmak yana bakar, kolu yatay tut.
