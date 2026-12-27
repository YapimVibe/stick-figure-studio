# Stick Figure Studio · Dots ve kod ajanları

Bu klasör bağımsız bir animasyon projesidir. Komutları repo kökünden çalıştır. Kullanıcının istediği sahneyi önce [hareket kılavuzundaki](skills/stick-figure/SKILL.md) ilgili API ile eşleştir. Galeri için kökteki `index.html` dosyasını aç. Yerel dosya erişimi ve terminal kullanımı gerekir.

## İlk çalıştırma

1. Node.js 20+, npm ve MP4 için FFmpeg (`libx264`) durumunu kontrol et. Yeni kopyada `npm run setup` çalıştır. Bu komut kilitli npm paketlerini kurar, Playwright için Chromium indirir ve çevrimdışı galeriyi sınar. Yerel Chrome kullanacaksan `CHROME` ortam değişkenini çalıştırılabilir dosyanın tam yoluna ayarla.
2. Kullanıcı kurulum veya örnek istiyorsa `npm run demo` çalıştır. Örnek 104 karelik bir fener kaldırma hareketidir. Çıktı `projects/demo/demo.mp4` olur. Bu komut mevcut demo sahnesini koruyup videoyu yeniden üretir.
3. Kullanıcı yeni bir video istiyorsa `npm run new -- film-01` ile boşta olan bir ad seç. `projects/film-01/web/scene.js` içindeki örnek planı istenen planlarla değiştir. Önizleme için aynı klasördeki `index.html` dosyasını aç. Proje motorun o anki kopyasını içerir.
4. `npm run render -- film-01` komutuyla `projects/film-01/film-01.mp4` üret. Dosyayı aç, başlangıç, el ve ayak temasları, bırakma ve son kareyi incele. Kullanıcıya MP4 ve düzenlenebilir proje yolunu ver.

## Kesintisiz sahne

Birden fazla eylem boyunca konum, nesne sahibi ve dekor korunacaksa [kesintisiz sahne örneğini](skills/stick-figure/scenes.md) kullan. `StickScene.compile` ile bir kez derle. Aynı anda çalışan farklı kişileri `parallel` ile grupla. `give` iki kişiyi de kullanır. Alıcının teması ve verenin bırakışını `plan.cues` üzerinden kontrol et.

## Kanal kodu

K01–K20 kodu veya bölüm kimliği verildiğinde önce [kanal hareketlerine](skills/stick-figure/channels.md) bak. Koda uyan plan için `StickChannels.compile` kullan. Hareketi senaryonun uygun yerine yerleştir. Olay zamanlarını `plan.cues` üzerinden al. K13, K19 ve K20 için rol ve zaman satırlarını eşleştir. Anlatıcıyı görünür bir karaktere atama. Konuşanın rol satırında `to` ile baktığı kişiyi, `reaction` ile o kişinin tepkisini seç. K19'da ikiliyi yakından izlemek için `follow:true` kullan.

K02, K03, K04, K08 ve K18'de yürüyüşle masa başı eylemini birleştirirken `approach` kullan. Kalem, mühür veya tokmak masadan alınacaksa karakter zaten yerindeyken `approach:{steps:0}` seç. İstenen temasları `at` ile plan zamanına bağla. Telefon konuşmasında `callBeats` için 0 ekrandaki kişi, 1 karşı taraftır.

K06'da parayı geri itmek için `performance:{exchange:'return'}`, karne karşılığında ekmek vermek için `performance:{exchange:'redeem'}` seç. K12'de kapalı şişeyi incelemek için `pickup:{item:'vial'}`, su içmek için `pickup:{item:'cup'}` kullan. Masa ve yudum zamanlarını `at` ile eşleştir.

K09'da irkilme, K11'de saklanıp kaçma, K14'te sınırı geçme, K16'da elden ele jeton atma ve K17'de elinden tutup kaldırma için `performance:true` seç. Hareket ile ışık ve nesne zamanlarını `at` üzerinden birlikte ayarla. Sahnedeki karakterleri kendin çiziyorsan yalnız efekt katmanını kullan.

K05 ve K15'te isim geçişini `lettering:true` ile aç. K07 ve K10'da seçenekler uzunsa sayaçtan önce `readFor` ile okuma süresi ekle. K07'de `replay` kullanırken su ve dekor için `source` saatini izle. K10'da iki karakterin cevaba tepkisi için `performance:true` seç.

## Hareket ve kamera

- 1080 × 1920, 30 kare/sn. `SHOTS` içinde planları sıralı ve boşluksuz tut. `draw(ctx, lt, t)` içindeki `lt` planın, `t` filmin saniyesidir. Tüm eklem ve nesneleri aynı zamandan örnekle.
- Yürüme ve koşuda `locomotion.js` ile `flow.js`, yazı ve kavramada `acting.js` ile `acting-props.js`, ifadelerde `drawDirectedStick` kullan. [Mimik örnekleri](Stick-Figure-Director-Rig/README.md) parametreleri gösterir.
- Yürüyüp masadan nesne almak, incelemek ve bırakmak için `StickPickup.draw` kullan. `x,y` son duruşu gösterir. Adım sayısı değiştiğinde süreyi `StickPickup.plan(physics).frames / 30` ile güncelle.
- Kapıdan giriş, tokalaşma, sarılma, omza dokunma ve konuşma jestleri için `StickSocial.compile` ve `StickMeet.draw` kullan. Konuşma varsa hece zamanlarını `beats` ile eşleştir.
- Masadan alıp ikinci kişiye götürmek için `StickDelivery.draw` kullan. `StickDelivery.plan(physics).cues` iki karakterin ortak zaman çizelgesidir. Alıcı kavramadan verenin eli açılmamalı.
- Ring için `StickRing`, parkur için `StickStunts`, araçlar ve nesneler için `drawWorkshop`, çarpışmalar için `rigid.js` ve `contact-lab.js` örneklerine bak. Birden fazla kişinin etkileşiminde `harbor.js`, sahne dövüşü, diyalog ve fener için `StickStage.draw` başlangıç noktasıdır.
- Taç, şut, kafa vuruşu ve göğüs kontrolünü `drawFootball` ile çiz. Hareket ve efekt zamanlarını `StickFootball.plan` üzerinden eşleştir. Uçakta `drawWorkshop` için `physics.mode` değerini `parked`, `start`, `takeoff` veya `landing` olarak seç.
- Dönen bir nesne için `StickDirection.propPose` ile tutuş noktalarını nesnenin kendi koordinatlarında belirle. Sabit duruştaki el hedeflerini `strictContact:true` ile kontrol et.
- Nesneyi tutan el ve sap aynı koordinat sisteminde olmalı. Kamera dönüşümünü dekorla karaktere birlikte uygula. Hareketi değiştirdiğinde eldeki nesneyi ve yere basan ayağı kare kare kontrol et.
- Motor değişikliğinde `npm test` çalıştır. İlgili klasörün `paketle.py` dosyası varsa bağımsız `izle.html` oynatıcısını Python 3 ile yeniden oluştur.

Varsayılan çıktı sessizdir. Seslendirme talep edilirse kılavuzdaki ayrı anlatımlı şablona geç. Yeni projeleri ve anahtarları Git'e ekleme. Bir araç çalışmıyorsa hangi adımda durduğunu ve hangi çıktıları doğruladığını belirt.

## Ortak varlık kütüphanesi ve hibrit 3D

Her yeni video öncesinde ihtiyaç listesini `asset-library/catalog.json` ile eşleştir; `npm run assets:find -- <kelime>` komutuyla mevcut mekân, hareket, karakter, eşya, malzeme ve efektleri ara. Varsa yeniden çizme. Yoksa bağımsız tekrar kullanılabilir modül oluştur, `reuseReview` gerekçesiyle `npm run assets:add` ve `npm run assets:check` çalıştır. Kullanıcı onayı almayan prototipleri onaylı diye yeniden kullanma. Yeni kalite varyantı eski sahneyi değiştirmemeli.

Hibrit 3D için `npm run hybrid:new -- <proje>` ve `npm run hybrid:render -- <proje>` kullan. Eski `StickScene.compile` oyunculuğu ve nesne sürekliliğini koru, 3D ortamı katalogdan seç. İş bitince `npm run hybrid:test` ve görsel/temas QA yap. VoysLity V4 Turbo tercih edilir; API anahtarlarını repo veya katalog kaydına koyma.

## Dizi videosunda karakteri kopyalama, `dizi/` kullan

Dikey diyalog dizilerinde yüz, el, kıyafet ve poz kodunu bölüm dosyasına kopyalama. [Dizi kütüphanesini](dizi/README.md) yükle ve `DiziRig.person(ctx, who, options)` çağır. Karakteri `CAST` veya `style` ile özelleştir. Yeni ortak parçaları `dizi/` altında geliştir. `node dizi/galeri.mjs` ile yüzleri ve büyütülmüş el, dirsek ve eşya temaslarını kontrol et. `node dizi/sina.mjs` ile çizim testini çalıştır.

## Komedi kütüphanesi: karakter, yüz, hareket, eşya, mekân

Sahne kurmadan önce buradakileri kullan; aynısını yeniden çizme.

- **İnsan karakter:** `style:{character:'teyze',mood:'mutlu'}`. Hazırlar: memur ciftci asker doktor romali lejyoner magara pijamali patron sef ogrenci kiz teyze nine kral dede hakim profesor genc sairane. Parça değiştirmek için `hat`, `hair`, `glasses`, `outfit`, `build`. Her videoda aynı iki adamı kullanma. Ayrıntı: `docs/gece/karakter.md`.
- **Canlı eşya karakter:** eşya konuşuyor, kaçıyor veya tepki veriyorsa onu oyuncu yap: `style:{character:'sarjAleti',mood:'kizgin',carry:'bavul'}`. Hazırlar: sarjAleti yeniKablo telefon buzdolabi calarSaat corap tostMakinesi kumanda televizyon bavul terlik supurge lamba caydanlik. Oyuncular arasında en az 850 birim bırak. Ayrıntı: `docs/gece/esya-karakter.md`.
- **Yüz:** mutlu kahkaha saskin sok korkmus sinsi utanmis uykulu aglayan hickiran kizgin nealaka gurur igrenme yalvaran donuk panik asik sersem dusunen seytani suclu uzgun endise hayalkirikligi rahatlama efor odak sakin. Bir videoda yüz sabit kalmasın; tepki anında değiştir.
- **Komik hareket:** `{action:'gag',motion:'slipFall',actor:0,duration:1.8}`. Adlar: surpriseJump jawDrop freeze point beg laughFall panicRun slipFall facepalm victoryDance shrug tiptoeSneak sobbing stompAngry wave faint ve 30 yeni hareket (`docs/gece/hareket3.md`). Her şakaya bir tepki hareketi koy. Ayrıntı: `docs/gece/hareket2.md`.
- **Eşya ve efekt:** `StickComicProps.draw(ctx,'fridge',{x,y,s})`, `StickComicFx.impactStar(ctx,...)`. Görsel liste: `node scripts/gallery.mjs` → `docs/galeri/index.html`.
- **Mekân:** 39 hibrit mekân var (`location.bathroom`, `location.barber-shop`, `location.coffee-house`, `location.wedding-hall`, `location.police-station`, `location.stadium` ...). `npm run assets:find -- mekan`. Hikâye nerede geçiyorsa o mekânı seç. Işık: `lighting:'day'|'evening'|'night'|'dramatic'`.
- **Bölüm derleyici:** kısa beat dosyasından hibrit sahne kurar. Örnek ve komutlar: `docs/gece/bolum.md`, `hybrid/bolumler/`.
- **Ses (ücretsiz, çevrimdışı):** sessiz hibrit videoya komik efekt ve müzik ekler: `node scripts/ses.mjs mix --project <proje>`. Çıktı `hybrid-ses.mp4`. Konuşma sesi anlamsız mırıltıdır, gerçek seslendirme değildir. Ayrıntı: `docs/gece/ses.md`.
- **Bölüm içinde mekân/ışık değişimi:** `locationCues:[{at:5.3,location:'location.swimming-pool'}]` ve `lightingCues:[{at:5.3,preset:'day'}]`. Elde tutulan eşyanın doğru çizilmesi için plan prop'una `comicItem:'charger'` ver. Oyuncuları birbirine yakın yerleştir (yaklaşık x=-400 ve 450; canlı eşyada en az 850 ara); uzak dururlarsa geniş planda küçücük kalırlar. Ayrıntı: `docs/gece/sahne3.md`.
- **İki kişilik hareket:** `{action:'interaction',motion:'slipperThrow',actor:0,to:1}`. Adlar: slipperThrow slapBonk pushFall chase hug highFiveMiss dragArm carryBack whisper tugOfWar runCircles hide sitEat sleepJolt packSuitcase plugSocket. Her videoda en az bir fiziksel etkileşim kullan. Ayrıntı: `docs/gece/etkilesim.md`.
- **El pozu:** `style:{handPose:{R:'thumbUp'},gloves:'#hex'}`. Pozlar: relaxed open flat fist point thumbUp grip pinch face. Yeni el çizme, `StickHands` kullan. Ayrıntı: `docs/gece/eller.md`.
- **Yaratık ve hayvan:** `style:{character:'kedi'}`. kedi kopek guvercin keci balik cin uzayliStajyer hayalet magaraBaba magaraAnne magaraCocuk bebek robot yatakAltiCanavar. Ayrıntı: `docs/gece/yaratik.md`.
- **Yüz kimliği:** her hazır karakterin kendi yüzü var. Değiştirmek için `face:{eyes:'uykulu',nose:'patates',head:'armut'}` veya `face:{seed:42}`. 35 ek komik ifade (yanbakis, sahtegulus ...) için `docs/gece/yuz2.md`.
- **64 hazır insan:** bakkal, muhtar, kurye, gelin, damat ve diğerleri `docs/gece/karakter2.md` içinde.
- **Yan ve arka görünüş:** `style:{view:'side'}` veya `views:[{at:2,view:'back'}]`. Biri gidiyorsa yandan yürüt. Ayrıntı: `docs/gece/yan-gorunus.md`.

## Örnek / yeni video üretme (kısa yol)

1. Kurulum: `npm run setup` ve `npm run hybrid:setup`.
2. `hybrid/bolumler/ornek-kisa.beat.json` dosyasını kopyalayıp yeni bir beat sheet yaz. Kılavuz: `docs/gece/derleyici.md`.
3. Önce `npm run bolum -- <dosya> --compile-only`, sonra `npm run bolum -- <dosya>`. Video `projects/bolum-<id>/` altına çıkar.
4. Teslimden önce videodan kareler alıp kendin bak: yüzler, eller, eşyalar, karakter boyu, altyazı taşması. Sorunluysa düzeltip yeniden render et.
5. Diğer alanlar (`fxCues`, `focus`, `focusProp`, `wordTimings`): `hybrid/bolumler/beat-sheet.schema.json`. İngilizce yerine şemadaki adları kullan.

## Reji: video sunum gibi durmasın

- Her repliğe `explain` verme. Tepkiye göre `nod`, `shake`, `shrug`, `walk`, `inspect`, `give`, `interaction` ve `gag` kullan; dinleyen de tepki versin.
- Planı değiştir: konuşmayı `medium`, vurucu cümle ve tepkiyi `close` / `reaction`, mekânı ve ikiliyi `two-shot` göster. Aynı plan arka arkaya üç kez gelmesin. `insert` yalnız eşya önemliyse, 1-1,5 saniye.
- Her 6-8 saniyede gözle görülür bir şey olsun: biri yürür, girer, eşya el değiştirir, mekân veya ışık değişir.
- Sessiz eşya planlarıyla video açma; ilk saniyede yüz ve olay olsun.
- Teslimden önce `node scripts/hybrid-frames.mjs` veya ffmpeg ile kare sayfası çıkarıp bak.
