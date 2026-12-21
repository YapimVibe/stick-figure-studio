# Kesintisiz sahne

Birinin elindeki nesne, ayakları veya konumu bir sonraki eylemi etkiliyorsa `StickScene.compile` kullan. Tek plan içinde yürüyüş, konuşma, teslim, tepki ve masada çalışma birleşebilir. Motor her kareyi verilen zamandan kurar. Önceki kareyi oynatmaya gerek yoktur.

## Dots için çalışan örnek

`npm run new -- mektup` ile yeni proje aç. `projects/mektup/web/scene.js` dosyasının tamamını aşağıdaki kodla değiştir. Planı çizim döngüsünün dışında bir kez derle.

```js
const WORDS = [];
const mektup = StickScene.compile({
  actors: [{x:-410}, {x:1380, flip:-1}],
  tables: {masa:320},
  props: [{id:'zarf', item:'letter', table:'masa'}],
  actions: [
    {action:'walk', to:'masa', watch:'zarf'},
    {action:'take', prop:'zarf'},
    {action:'inspect', expression:'doubt'},
    {parallel:[
      {action:'walk', meet:1, text:'Bu mektup sana gelmiş.', watch:1},
      {actor:1, action:'nod', delay:.38, watch:'zarf', expression:'surprise'}
    ]},
    {id:'teslim', action:'give', to:1},
    {parallel:[
      {action:'walk', to:-40, watch:1},
      {actor:1, action:'inspect', expression:'relief', text:'Sonunda geldi.'}
    ]},
    {actor:1, action:'walk', to:'masa'},
    {actor:1, action:'place', table:'masa'},
    {actor:1, action:'wave', watch:0}
  ],
  duration:16,
  at:{'teslim.contact':8.1,'teslim.release':8.7},
  follow:true
});
const SHOTS = [{
  start:0, end:mektup.frames/30, tr:'cut',
  draw(ctx,lt){ mektup.draw(ctx,lt,{drawActor:drawDirectedStick}) }
}];
```

İlk karakter zarfı alır. İkinci karakter, mektubu getiren kişi yürürken zarfa bakıp başını sallar. 8,1 saniyede ikisi de zarfa dokunur. 8,7 saniyede ilk karakter bırakır. Alıcı okurken diğeri geri çekilir. Zarf son karede masada kalır.

## Yerleşim ve hareketler

Zemin `y=0`, karakter boyu yaklaşık 1000 birimdir. Sağa doğru x artar. `actor` dizideki indekstir ve varsayılanı 0'dır. `flip:1` sağa, `flip:-1` sola baktırır. `style` içinde kıyafet, şapka ve renk seçebilirsin. Bakış yönü ile yürüme yönü bağımsızdır. Karakter arkasındaki hedefe geri adımlarla gider. Çarpışmasız güzergâhı ve mobilya aralıklarını sahneyi kurarken seç.

| Eylem | Kullanım | Özel zamanlar |
|---|---|---|
| `walk` | `to:520` ile koordinata, `to:'masa'` ile masaya, `meet:1` ile karşıya bakan sabit kişiye yaklaş | `arrive` |
| `take` | `prop:'zarf'` ile masadan al | `contact`, `lift` |
| `inspect` | Eldeki nesneyi yüze yaklaştır | `read` |
| `give` | `to:1` ile karşıdaki boş ele ver. İki karakter arası 640–730 birim olmalı | `offer`, `contact`, `release` |
| `place` | `table:'masa'` ile önündeki boş masaya bırak | `land`, `release` |
| `wait`, `wave`, `nod`, `shake`, `explain`, `shrug` | Bekle, el salla, onayla, reddet, anlat veya omuz silk. Elde eşya varsa serbest kol jest yapar | `start`, `end` |
| `cards`, `dial`, `phone`, `circle`, `stamp`, `gavel` | Boş elle kart diz, kasa çarkını çevir, telefon aç, işaretle, mühürle veya tokmak vur | İlgili `StickDesk` işaretleri ve alet temasları |

Mektup, paket ve şişe için sırasıyla `letter`, `parcel`, `vial` kullan. Nesneyi başlangıçta bir masaya veya `actor:0` ile bir ele ver. Her masada ve her karakterin elinde bir nesne olabilir. `weight` 0 ile 1 arasında değişir. Yük arttıkça adım süresi uzar, bilek alçalır ve taşıma salınımı azalır. Şişedeki sıvı hızlanma ve frenlemeye tepki verir, durunca yataya döner. Masa merkezi kişinin önünde 280–350 birim uzakta olmalı. `walk` masa adıyla kullanıldığında bu aralığı kendi ayarlar.

K02, K03, K04, K08 ve K18 için masa başı eylemleri karakterin o anki yerinin önüne kendi çalışma alanını ekler. Bu alan sahnenin başından itibaren görünür. Mühür izi, işaret ve kartların son konumu karakter uzaklaştığında korunur. Her işlem için ayrı yer ayır. Örneğin bir karaktere sırayla `{action:'stamp'}`, `{action:'walk',to:700}`, `{action:'phone'}` ver. Aynı alana bir de `tables` ile ikinci masa yerleştirme.

## Zamanlama, konuşma ve doğrulama

- Her eyleme `id`, saniye cinsinden `duration` ve başlangıç gecikmesi için `delay` verebilirsin. `parallel` içindeki en uzun iş bittiğinde sıradaki grup başlar. Aynı grupta her karaktere tek eylem ver. Teslim iki kişiyi de kullanır.
- `watch:1` hareket eden kişiyi, `watch:'zarf'` nesneyi izler. `expression` için `StickAct.expressions` listesinden seçim yap. Ses üretmeden ağız hareketi için `text` kullan. Sözcük süreleri biliniyorsa `words:[{w:'göl',s:.2,e:.5},{w:'ev',s:.8,e:1.1}]` ver. Süreler eylemin kendi başlangıcına göredir. Doğrudan hece için `beats:[[.3,.1,28]],shapes:['ö']` kullanılabilir.
- `plan.cues` içinde her eylemin `id.start`, `id.end` ve temas zamanları bulunur. Kimlik vermezsen sırasıyla `a1`, `a2` kullanılır. `at` ile olayları planın içindeki saniyelere bağla. Süre değiştiğinde eklemler, nesne ve dudaklar aynı zaman eğrisini izler.
- `plan.sample(t)` içindeki `actors`, `props`, `stations` alanlarını kontrol et. Bir nesnenin `center` değeri dünya koordinatıdır. `holders` o anda temas eden kişi indekslerini, `actor` veya `table` taşıyanı gösterir. Her karede el ile kavrama noktası çakışmalı.
- Sabit kadraj varsayılandır. `follow:true` oyuncuları birlikte izler. `plan.draw(ctx,t,{flip:-1})` sahnenin tamamını aynalar. `drawSet(ctx,camera,state)`, `drawTable(ctx,x,id)` ve `drawObject(ctx,prop)` ile çizimi değiştirebilirsin. Nesne çiziminde yerel başlangıç sol kavrama noktasıdır, diğer tutuş x değeri `2*prop.half`, alt kenar y değeri 72 olur.
