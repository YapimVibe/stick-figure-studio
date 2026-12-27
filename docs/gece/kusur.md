# Kusur turu · ifade, zemin, siluet, eşya

`npm test` sonda geçti (çıkış 0). İki görsel tur: `docs/gece/kusur/once-*.png` ve `sonra2-*.png`. `sonra1-*` ara tur.

## İfade

Senaryo etiketleri `expressions.js` içinde yoklandı. `sad`, `worry`, `disappointment`, `excitement` ayrı çizildi. `calm`, `focus`, `relief`, `effort` StickAct vektörünün üstüne yazıldı. `exertion` → `effort`. Türkçe takma adlar: `uzgun`, `endise`, `hayalkirikligi`, `rahatlama`, `cabalama`, `odak`, `sakin`, `heyecan`.

`StickExpressions.resolve` / `sample` ve `StickWardrobe` bilinmeyen mood veya expression için `calm` kullanır; `drawStick({mood:'xyzzy'})` çizilir.

```js
drawStick(c,{character:'memur',expression:'worry',x:400,y:900,s:420})
StickExpressions.sample(0,[{at:0,pose:'disappointment'}],{rest:'calm'})
```

Kanal yüzlerinde `bold` 0 kaldı. Aksi halde K12 yudum ağzı 23 yerine 23,92 oluyor ve `check-counter` dudak izini kaçırıyordu.

## Hareket

- Yatış/oturuş: saç sarkması kısaldı, önlük kısaldı, şapka yatayda katlandı, gövde zemin çizgisinin altına kırpıldı. `laughFall` / `beg` / `sobbing` karelerinde taç, kuyruk, hasır şapka ve önlük çizginin üstünde.
- `facepalm` eli `[188,-34]`. Renkte avuç yüzde; siluette kafanın yanında çıkıntı var. El–kafa uzaklığı 191.
- `slipFall` yatışında kollar gövdeye bükülü; giyimli kolda `hold` 1, uzuv kalınlığı yatışta artıyor. Doktor ve nine karelerinde ince kopuk kol yok.

## Eşya

Sık geçen eksikler: `map`, `bell`, `medal`, `radio`, `headphones`, `armchair`, `hammer`, `binoculars`, `blanket`, `oilcan`, `kask`, `shelf`. Ateş: `StickComicFx.fire`. Harita ikinci turda kara, su, yol ve kat iziyle yeniden çizildi; çekiç büyütüldü.

```js
StickComicProps.draw(c,'map',{x:200,y:300,s:1.2})
StickComicFx.fire(c,{x:200,y:400,s:1.4,t:0.3})
```

## Kareler

- Önce: `docs/gece/kusur/once-ifade.png`, `once-zemin.png`, `once-slip.png`, `once-facepalm.png`
- Sonra: `docs/gece/kusur/sonra2-ifade.png`, `sonra2-zemin.png`, `sonra2-slip.png`, `sonra2-facepalm.png`, `sonra2-esya.png`, `sonra2-fx.png`

## Kalan

- `StickScene` hâlâ `scene-motion.js` içinde `StickAct.face` çağırır. `style:{mood:'xyzzy'}` örneklemede `Unknown expression xyzzy` atar. `gag` + bilinmeyen `expression` `StickScene: unknown expression` atar. Bu iki dosya bu alanın dışında.
- `facepalm` silueti `point` ile hâlâ en yakın çift (fark %26). El görünür, avuç silueti tam ayrılmıyor.
- Yatan kral tacı zemine değmesin diye biraz basık kalıyor.
- `docs/gece/ihtiyac.md` içindeki yangın tüpü, baston, pankart, kamyon gibi daha seyrek eşyalar duruyor.
