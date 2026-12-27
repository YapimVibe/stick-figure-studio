# Yan ve arka görünüm · sonuç

## Eklenenler
- `views.js` (`StickViews`): önden, yandan (profil) ve arkadan görünüm; aralarında hızlı, yumuşak dönüş. 7 beden, 18 saç, 22 şapka, 16 kıyafet, 6 gözlük, 7 sakal/bıyık, 3 burun ve 30 yüz adı için çalışır.
- `wardrobe.js`: küçük kanca, `views.js` için paylaşılan çizim parçaları, önü ve arkası farklı derinlikte etek.
- `index.html`: bir script satırı. Hibrit motor aynı sırayı kendiliğinden alır.
- `engine/tools/view-sheet.cjs` (kontakt sayfaları), `engine/tools/check-views.cjs` (`npm test` içinde kendiliğinden çalışır).

`view` ve `views` verilmezse eski çizim aynen kalır.

## Kullanım
```js
// Sabit görünüm
{x:-600, style:{character:'memur', view:'side'}}            // front | side | back (on, yan/profil, arka/sirt)
// Zamana bağlı: saniye, sahne ipucu veya bir eylem boyunca
{x:-600, style:{character:'genc', view:'front', views:[
  {during:'git', view:'side'},                               // yürürken profil, bitince eski görünüm
  {at:'ver.start', view:'back', delay:.2, turn:.4},          // turn: dönüş süresi (sn)
  {during:'don', view:'side', heading:-1}]}}                 // ters yöne yürürken yüzünü o yöne çevirir
// Tek çizim
drawDirectedStick(ctx,{character:'kral',gait:'walk',view:'side',x:540,y:1500,s:900,t})
```
- `heading:-1` oyuncunun `flip` yönünün tersine bakar. Sahnede geriye giden `walk` bununla geri geri değil, ileri yürür. `gait` çiziminde `heading` yok sayılır; orada `flip` kullanın.
- `turn` verilmezse dönüş açıya göre 0,16-0,46 sn sürer. Önce baş döner, gövde izler, ayaklar sırayla adım atar.
- Bilinmeyen görünüm, yön, süre veya ipucu adı hata verir.

## Kareler (`docs/gece/yan-gorunus/`)
karakterler, sac, sapkalar, kiyafetler, beden, yuz, ifadeler, donus, yuruyus (yürüme/koşma), sahneyuruyus (iki yöne), sahne (mektup alıp verme), sahnedonus, masa (6 masa işi, yan ve arka), gag, jest.
Yenilemek için: `flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/view-sheet.cjs [sayfa]`

## Doğrulama
- 7 beden × 4 görünüm × tam sahne: 5488 tutuşta en büyük kayma 0,00006; 23240 basan taban örneğinde kayma yok (1e-12 altı). Birim: figür boyu yaklaşık 1000.
- Ters yöne yürüyüşte 403 topuk/burun basışında kayma ve zemine batma yok. `gait` yürüme/koşmada ayaklar önden çizimle aynı yerde.
- Önden çizim: HEAD ile 429 karede piksel farkı 0.
- Testin yakalayıp düzelttirdiği hata: eli doluyken tam arkadan geçerek dönen oyuncunun boştaki kolu bir karede öbür yana sıçrıyordu.

## Eksikler
- Canlı eşyalar (`StickObjects`), yaratıklar ve `sil` (siluet) `view` alanını görmez; önden çizilir.
- Kameraya doğru veya kameradan uzağa yürüyüş yok; arka görünümde yürüyüş yana doğru gider.
- Baş üç ayrı çizimdir (3/4 ön, profil, arka). Yandan arkaya dönüşte bir kare boyunca yüz neredeyse boş kalır; normal hızda göz kırpma gibi okunur, `turn` uzatılırsa görünür.
- Telefon profilde kulakta değil yüzün önünde durur; el teması noktası sabittir.
- El sallama (`wave`) ve zafer dansında kol bazı karelerde profil yüzünü kısmen örter; sinsi yürüyüş ve omuz silkme önden daha iyi okunur.
- `beanie`, `crown`, `fez` gibi yuvarlak şapkalar yandan ve arkadan aynı çizimi kullanır; taç taşları arkada da görünür.
- Kel kafanın ense saçı arkadan bir bant gibi okunabiliyor.

## `npm test` notu
`check-objects.cjs` şu an "table out of reach" ile düşüyor. Bu alanın değişikliğinden değil: hiçbir yerel değişiklik olmayan saf HEAD'de de aynı yerde düşüyor. Bir önceki commit'te geçiyordu. Neden: `cc90570` ile gelen otomatik sahneleme, testteki oyuncuyu x=-400'den -475'e alıyor; masa -80'de kaldığı için uzaklık 395 oluyor (izin verilen 280-350). Düzeltme bölüm derleyicisinde yapılmalı.

Diğer bütün test dosyaları geçiyor, `hybrid:test` geçiyor.
