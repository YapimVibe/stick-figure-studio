# Meslek kostümleri

44 yeni karakterin çoğu aynı gövdeye farklı şapka takıyordu. Artık her birinin kendine ait kıyafet parçası ve elinde ya da üstünde taşıdığı bir eşya var. Rol, düz siyah silüette ve telefon boyunda da okunuyor.

## Eklenenler

- **Elde tutulan (`held`)**: 53 kayıt. Mikrofon, makas, çay tepsisi, balta, fotoğraf makinesi, özçekim çubuğu, direksiyon, pala, buket, yüzük kutusu, ev tabelası, oklava, terlik ve diğerleri. `StickComicProps` içindeki her eşya adı da çalışır.
- **Üstte taşınan (`gear`)**: 17 kayıt. Oksijen tüpü, kurye kutusu, sırtta kılıç, çuval, gitar, ördekli simit, papağan, kuşak, havlu, omuzluk ve diğerleri.
- **Şapkalar**: yeni şapkaların hepsi yeniden çizildi; 14 yeni şapka eklendi (şnorkelli bone, bigudi, hemşire kepi, boynuzlu miğfer, kulaklık, kulak arkası kalem...). Kaşın üstünde bitiyorlar.
- **Kıyafetler**: uzay tulumu, smokin, gelinlik, itfaiyeci montu, forma, mayo ve palet, cüppe, önlük. Çıplak kol ve bacak için `'skin'` rengi kullanılabilir.
- **Gözlük**: `goggles` (deniz gözlüğü) ve `patch` (göz bandı).

```js
{character:'berber'}                                   // makas ve tarakla gelir
{character:'bakkal', held:false, gear:false}           // eşyasız
{outfit:'suit', held:{L:'kahve', R:'evrakcantasi'}}    // istediğin kişiye
{outfit:'tee', gear:['gitar'], held:{L:'fret', R:'strum'}}
{character:'damat', hatFit:270}                        // yüksek şapkayı basık çiz
```

Eldeki eşya, el sahnede bir şeye uzandığında kaybolur ve el boşalınca döner. Tutuş noktaları değişmedi.

## Düzeltilenler

- **`gelin`**: duvak yandan yüzü kapatıyordu, çünkü önden çizim aynen kullanılıyordu. Yan ve arka çizimi ayrıldı.
- **`komsu_teyze2`**: duvaklı görünmesinin nedeni kayıttaki yanlış şapkaydı (`hat:'veil'`). Artık sarı yazma takıyor.
- **`ninja` ve `hirsiz`**: yandan bakınca gözleri maskenin altında kalıyordu.
- **Saçlar**: `dreadlocks` yüzün üstüne çizgi atıyordu. `quiff` ve `chonmage` yandan başın üstünde boşta nokta bırakıyordu.
- **Yanak bandı**: tek şerit sigara gibi duruyordu, çapraz iki şerit oldu. Eski `lejyoner` karakterinde de değişti.
- **`scripts/gallery.mjs`**: betik listesini artık `index.html` dosyasından alıyor, `faces.js` ve `views.js` de yükleniyor. 64 karakterin hepsi ve 16 hareketin hepsi çiziliyor.
- **Yüksek şapka ve hale**: hale yeni şapkaların tepesine oturuyor. `hatFit:n` şapkayı kafa merkezinden `n` birim yukarıda bitiriyor. `StickWardrobe.headroom(style)` kadrajın bırakması gereken boşluğu veriyor.

## Kareler

- [Roller](meslek/roller.png), [silüet](meslek/siluet.png), [telefon boyu](meslek/telefon.png), [yakın yüz](meslek/yakin.png)
- [Ön, yan, arka](meslek/gorunum.png), [yan ve arka silüet](meslek/gorunum-siluet.png)
- [Sahnede al-ver](meslek/sahne.png), [yürüme, koşma, hale, hatFit](meslek/hareket.png)
- [Önceki silüet](meslek/once/siluet.png), [1. tur](meslek/tur1/siluet.png), [2. tur](meslek/tur2/siluet.png)

Yeniden çizmek için: `CHROME=/usr/bin/google-chrome flock /tmp/sfs-render.lock node docs/gece/meslek/kontakt.cjs [sayfa]`

## Bilinen kusurlar

- Silüette en zayıflar: `baba`, `fotografci`, `komsu_teyze2` ve `spiker`. `polis` ile `guvenlik` şapkadan benziyor, renk ve yelek ayırıyor.
- Yandan bakınca iki eldeki eşya üst üste biniyor (`muhtar`, `viking`, `kraliyet_kadini`). `dede3`, `kapici` ve `buyucu` elindeki sap yüzün önüne geliyor.
- İki kişi çok yakın durursa eldeki eşya verilen nesneyi örtebiliyor. O sahnede `held:false` kullan.
- Eşya elde tutulurken o kol yürüyüşte sallanmıyor.
- Dar kadraj sorunu kısmen çözüldü: kamera dosyası bu alanın dışında olduğu için `headroom` değerini henüz kullanmıyor. Şimdilik `hatFit` elle verilmeli. Kask, duvak ve kapüşon gibi başı saran şapkalarda `hatFit` etkisiz.
