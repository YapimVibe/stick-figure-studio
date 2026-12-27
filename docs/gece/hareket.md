# Hareket teslimi

- Hibritteki çömelik yürüyüşün kaynağı `scene-motion.js` içindeki `ground` hesabıydı. Kalça `-297` değerine sabitleniyor, iki bacak aynı kalça düğümünden çözülüyor ve destek ayağıyla gövde arasında sürekli dar bir açı oluşuyordu. Düzeltme, 155+155 bacak boyunu ve iki ayrı kalça soketini kullanıyor, kalçayı ayak ankrajlarının izin verdiği en yüksek konuma çıkarıyor. Yürüyüş işaretleri `sole` ile zeminde kilitli kalıyor.
- `gag-motions.js` içinde 16 deterministik hareket var. `surpriseJump`, `jawDrop`, `freeze`, `point`, `beg`, `laughFall`, `panicRun`, `slipFall`, `facepalm`, `victoryDance`, `shrug`, `tiptoeSneak`, `sobbing`, `stompAngry`, `wave`, `faint`. Her biri hazırlık, aşırı tepki ve yerine oturma eğrisini kullanıyor. `GagMotions.sixFrameStrip(name)` altı karelik şerit durumlarını döndürüyor.
- StickScene satırı örneği

```js
{action:'gag', motion:'surpriseJump', actor:0, duration:1.8}
```

İfade `pose.face` içinde, konum `pose.hip` ve eklemler içinde kaldığı için plan örnekleri arasında süreklilik korunuyor.

Görsel iki tur kontrolü `gag-strip.png` içinde. Her satır bir hareket, her satırda altı kare var. Kaynak HTML `gag-strip.html`.

Kontroller

- `npm run hybrid:test` geçti.
- 16 hareketin her biri için 0.1 saniyelik örnekleme ve erişilebilir eklem kontrolü geçti.
- `node skills/stick-figure/engine/tools/check-locomotion.cjs` geçti. Ayak kayması yaklaşık `4.7e-5` birim altında.
- `npm test` mevcut `check-approach.cjs` içinde önceden beklenen boş script listesi ile `wardrobe.js` arasındaki farkta duruyor. Hareket değişikliğiyle ilgili bir hata raporlamadı.
