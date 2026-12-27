# Karakter alanı · sonuç

## Eklenenler
- `expressions.js`: 22 ifade (istenen 16 + panic, smitten, dizzy, thinking, evil, guilty), yumuşak geçiş, geçişte göz kırpma, düzenli/çift kırpma, zamana bağlı ter, gözyaşı, öfke işareti, uyku balonu.
- `wardrobe.js`: 18 saç, 7 sakal/bıyık, 6 gözlük, 3 burun, 19 şapka (+3 eski), 16 kıyafet, 7 beden (birleştirilebilir), 20 hazır karakter.
- Küçük kancalar: `acting.js` (ifade genişletme), `chars.js`, `stage-scene.js` (el teması, sahne zamanı), `scene-motion.js` ve `scene-plan.js` (`mood`, Türkçe ifade adları), `director-rig.js`, `index.html`, `build-hybrid-runtime.mjs` (iki dışa aktarım).
- `Stick-Figure-Director-Rig/kontakt.cjs` (kontakt sayfaları), `engine/tools/check-wardrobe.cjs` (`npm test` içinde kendiliğinden çalışır).

Yeni alanlardan hiçbiri verilmezse eski çizim aynen kalır.

## Kullanım
```js
// StickScene ve hibrit sahne: hepsi actor.style içinde
{actors:[
  {x:-600, style:{character:'teyze', mood:'mutlu'}},
  {x:700, flip:-1, style:{character:'kral', hat:'fes', build:['kisa','tombul'],
    faces:[{at:0,pose:'donuk'},{at:'give.contact',pose:'sok',blend:.2},{at:'give.contact',delay:1,pose:'kahkaha'}]}},
  {x:1500, style:{hair:{type:'topuz',color:'#a5562f'}, glasses:'yuvarlak', outfit:{type:'takim',color:'#7a2f3f'}, build:'uzun'}}],
 actions:[{action:'inspect', expression:'nealaka'}]}
// Tek çizim
drawDirectedStick(ctx,{character:'memur',expression:'sinsi',x:540,y:1500,s:900,t})
```
- `mood`: boştaki yüz. `expression` (style içinde): sabit yüz. `faces`: zaman çizelgesi; eylemin yüzünün yerine geçer, konuşurken ağız heceleri izler. `at` saniye veya sahne ipucu adı.
- Eylemdeki `expression` da yeni adları alır. `character` her alanda ezilebilir; şapkayı kaldırmak için `hat:false`.
- İfadeler: mutlu kahkaha saskin sok korkmus sinsi utanmis uykulu aglayan hickiran kizgin nealaka gurur igrenme yalvaran donuk panik asik sersem dusunen seytani suclu.
- Karakterler: memur ciftci asker doktor romali lejyoner magara pijamali patron sef ogrenci kiz teyze nine kral dede hakim profesor genc sairane.
- Bütün adlar: `StickWardrobe.hairs/hats/outfits/...` ve `StickWardrobe.aliases`.

## Kareler (`docs/gece/karakter/`)
ifadeler, ifadeler-karakterli, ifadeler-telefon (gerçek telefon boyu), karakterler, kiyafetler, sac, sapkalar, yuz, beden, gecis, yuruyus (yürüme/koşma), sahne (mektup alıp verme), masa (6 masa işi), gag, hibrit-1/2 (gerçek Remotion karesi).
Yenilemek için: `flock /tmp/sfs-render.lock node Stick-Figure-Director-Rig/kontakt.cjs [sayfa]`

## Doğrulama
- 7 beden × tam sahne: 2751 el teması ve 11620 taban örneğinde kayma 1e-12 biriminin altında.
- Eski çizimler: HEAD ile 106 karede piksel farkı 0.

## Eksikler
- Boy farkı `gait`, `conversation`, `StickScene` ve durağan çizimde çalışır. Kendi zemini veya eşi olan eski kliplerde (tırmanma, sarılma, ring) temas bozulmasın diye yalnız en ve görünüş değişir.
- Çocuk ve kısa boylular eşyayı yetişkinle aynı yükseklikte taşır; kol biraz uzar.
- Yüz hep 3/4 öndendir; tam yan veya arkadan görünüm yok.
- `sil` (siluet) kıyafetsiz eski gövdeyi çizer.

## Hareket alanına not
- `npm test` şu an `check-scene.cjs` içinde duruyor: "jump at task.start by 46.47". Yalnız karakter değişiklikleriyle (HEAD üstünde) aynı test geçiyor; fark `scene-motion.js` içindeki yeni ayakta duruş yüksekliğinden (-326) geliyor. Masa işlerinin başlangıç duruşu eşitlenmeli. Diğer 24 test dosyası geçiyor.
- `gag.png` / panicRun: `gag-motions.js` kalçayı kaydırıyor ama kol ve bacak köklerini taşımıyor; uzuvlar gövdeden kopuyor.
- Gag'ler yeni yüzleri kullanabilir: jawDrop → shock, freeze → scared, sobbing → sobbing, stompAngry → furious, laughFall → laugh, beg → pleading.
