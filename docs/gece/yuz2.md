# Yüz 2: yüz kimliği ve 35 yeni ifade

## Eklenenler

- **Yüz kimliği** (`faces.js`, `StickFaces`): ifade değişse de aynı kalan özellikler. 13 göz, 10 kaş, 12 burun, 11 ağız/diş, 9 kafa, 5 kulak, 10 işaret (çil, ben, kırışık, yara izi...) ve 8 göz rengi. Göz rengi için `#hex` de yazılabilir.
- **64 hazır karakterin her birine ayrı yüz.** Aynı kafa + göz + burun üçlüsü iki karakterde birden yok.
- **Tohumdan rastgele yüz:** aynı tohum her zaman aynı yüzü verir.
- **35 yeni ifade**, Türkçe ve İngilizce adlarla: yanbakis, ifadesiz, sahtegulus, gulmemeyecalisan, zirlayan, ukala, supheli, beyindonmasi, hapsirik, acikmis, kiskanc, sikilmis, esneyen, beyniyandi, dilcikaran, gozkirpan, gerginsiritma, dudakbuken, oguren, hayran, planyapan, gozdeviren, paragoz, opucuk, kafasikarisik, fikir, ruhucikti, gozuseyiren, lezzetli, agziyanan, masum, nakavt, bagiran, vaybe, nutkututulan.
- Hepsi önden ve yandan ayrı çizilir. Kafa biçimi arkadan da görünür. Saç, şapka ve sakal kafayla birlikte ölçeklenir.

## Kullanım

```js
{character:'memur'}                                        // kendi yüzüyle gelir
{character:'memur',face:{mouth:'altin'}}                   // yüzü kalır, dişi altın olur
{face:{eyes:'uykulu',nose:'patates',head:'armut',marks:['cil','ben'],iris:'yesil'}}
{face:{seed:42},hair:'bob',outfit:'tee'}                   // hep aynı rastgele yüz
{face:{preset:'dede'}}                                     // başka karakterin yüzü
{character:'memur',face:{preset:'klasik'}}                 // eski düz yüz
{actor:1,action:'wait',expression:'supheli'}               // sahne eyleminde ifade
```

Birden çok göz, ağız veya işaret dizi olarak verilir: `eyes:['uykulu','torbali']`. Tanınmayan parça adı `RangeError` verir. Adların tam listesi: `StickFaces.eyes`, `.brows`, `.noses`, `.mouths`, `.heads`, `.ears`, `.marks`, `.irises` ve `.alias`.

**Dikkat:** hazır karakterler artık kendi yüzleriyle çizilir. Eski videonun yüzü aynen kalsın istenirse `face:{preset:'klasik'}` yazılır.

## Kareler (`docs/gece/yuz2/`)

- Yüzler: [yuzler](yuz2/yuzler.png), [telefon boyu](yuz2/yuzler-telefon.png), [parçalar](yuz2/parcalar.png), [rastgele](yuz2/rastgele.png)
- Karakterler: [yakın](yuz2/karakterler.png), [telefon boyu](yuz2/karakterler-telefon.png), [ön/yan/arka](yuz2/yandan.png)
- İfadeler: [önden](yuz2/ifadeler.png), [yandan](yuz2/ifadeler-yandan.png), [telefon boyu](yuz2/ifadeler-telefon.png), [karakterlerle](yuz2/ifadeler-karakterli.png)
- Uyum: [kafa × şapka](yuz2/kafalar.png), [kafa × saç/sakal](yuz2/saclar.png), [dönüş](yuz2/donus.png), [sahne](yuz2/sahne.png)

Yeniden üretmek için: `node skills/stick-figure/engine/tools/face-sheet.cjs [sayfa]`

## Kontrol

- Üç görsel tur yapıldı. Armut kafadaki kırık, yassı ve patates burun, dişler, ruj, öpücük, göz kırpma yıldızı, yandan yanak ve burun yerleşimi düzeltildi.
- Yeni `check-faces.cjs` geçti: her parça önden ve yandan farklı, yüzler ve ifadeler tek, tohum tekrarlanabilir, kafa biçimi eli ve ayağı oynatmıyor.
- `npm test` geçti. `npm run hybrid:test` geçti.
- Eski motorla 228 karelik piksel karşılaştırmasında 226 kare aynı. Kalan ikisi `veil` saçı ve duvağı; ikisini de kadro işi değiştirdi, yüz işi değil.

## Eksikler

- **Duvak yandan bütün yüzü kapatıyor** (`gelin`, `komsu_teyze2`). `views.js` içinde duvağın profil çizimi yok; bu işte düzeltilmedi.
- Telefon boyunda ince ayrıntılar (diş teli, altın diş, güzellik beni) kaybolur. Karakteri kafa, göz, burun ve kaş ayırır. Bıyık ağzı örterse diş hiç görünmez.
- Telefon boyunda birbirine en yakın ifadeler yanbakis/sikilmis ve ukala/vaybe. Yakın planda rahat ayrılırlar.
- Yandan arkaya dönerken gözler bir iki kare çok daralır. Dönüş zaten böyleydi.
- Hale, ampul ve soru işaretleri uzun şapkanın üstüne çıkar; dar kadrajda üstten kesilebilir. Kabarık saçta (afro) saçın üstüne biner.
- `scripts/gallery.mjs` kendi dosya listesini kullanıyor ve `faces.js` listede yok; galeride eski yüzler görünür.
- Kalite `prototype`, kullanıcı onayı bekliyor.
