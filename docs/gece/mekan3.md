# Mekân 3 · 21 komedi seti (yeniden yapım)

İlk sürüm reddedildi: düz renkli dikdörtgenler, havada duran şekiller, oyuncu yüzünü kesen tahta. 21 setin tamamı sıfırdan yazıldı. Kimlikler ve `update(t)` aynı kaldı.

Ölçüt: etiket gizliyken yer ilk bakışta anlaşılmalı, hiçbir şey oyuncunun önüne geçmemeli.

## Setler

| Kimlik | Yeri belli eden nesneler |
|---|---|
| `location.bathroom` | ayaklı küvet, duş, zincirli rezervuar, klozet, oval ayna, lastik ördek |
| `location.balcony` | çizgili tente, çamaşır ipi, korkulukta uyuyan kedi, karşı apartmanlar |
| `location.rooftop` | güneş enerjisi ve su tankı, tuğla baca, antenler, gün batımı silueti |
| `location.barber-shop` | kırmızı berber koltuğu, dönen berber direği, ampullü aynalar |
| `location.coffee-house` | semaver, okey masası, tavla, televizyonda maç, çay ocağı |
| `location.wedding-hall` | gül kemeri, katlı pasta, kırmızı halı, avize, balonlar |
| `location.bazaar` | çizgili kemerler, cam fenerler, baharat çuvalları, kilimler |
| `location.village-square` | akan taş çeşme, traktör, tavuklar, çınar, kiremit damlar |
| `location.gym` | halter sehpası, kum torbası, dambıl rafı, halkalar, neon |
| `location.restaurant` | alevli tava tutan aşçı, tebeşir menü, kareli örtülü masalar |
| `location.police-station` | parmaklık ve mahkûm, boy cetveli, ipucu panosu, siren |
| `location.bus-interior` | kayan durak yazısı, tutamaçlar, koltuklar, akan şehir |
| `location.plane-cabin` | koltuk sıraları, bulutlu pencereler, dolaplar, servis arabası |
| `location.beach` | dalgalar, şemsiye, kumdan kale, yelkenli, cankurtaran kulesi |
| `location.mountain-snow` | kardan adam, zirveler, teleferik, ahşap kulübe, yağan kar |
| `location.desert` | piramitler, deve, kaktüs, vaha, yol tabelası |
| `location.forest-night` | kamp ateşi, dolunay, baykuş, ateş böcekleri, çadır |
| `location.genie-lamp-interior` | altın lamba boynu, mor duman, hazine, uçan halı, cin portresi |
| `location.spaceship-bridge` | halkalı gezegen gören cam, hologram küre, konsollar |
| `location.inside-fridge` | dev süt kutusu, ketçap, peynir, turşu, cam raf |
| `location.stadium` | fileli kale, dalgalanan tribün, skor tabelası, top |

## API

```json
{"location": "location.bazaar", "locationCues": [{"at": 4, "location": "location.barber-shop"}]}
```

Yeni set yazmak için `hybrid/src/library/locations/kit3.mjs`:

```js
import {paint, place} from './kit3.mjs';
export default place('ornek', d => {
  d.floor(paint('ornek-zemin', 2, 2, 200, P => P.fill('#c98')));      // ölçüler metre
  const top = d.ball('#d8402f', 0, 1, -1.5, .3);                      // oyuncuların arkasında, aradaki boşlukta
  d.tick(t => { top.position.y = 1 + Math.sin(t) * .1; });            // update(t)
});
```

Kadraj kuralı dosyanın başında yazılı: yakın planda yalnız baş üstündeki bant (y 2,1–3,3) ve yan şeritler görünür. İmza nesneler oraya ve oyuncuların arasına (x≈0) konur. Boyu 0,45 m'yi geçen hiçbir şey z > -0,3 bölgesine girmez.

## Kareler

`docs/gece/mekan3/` altında:

- `tur3-wide.jpg`, `tur3-two-shot.jpg`, `tur3-medium.jpg`, `tur3-medium-1.jpg`, `tur3-close.jpg`, `tur3-close-1.jpg`: son hâl, 21 mekân × 6 kadraj
- `isik-night-wide.jpg`, `isik-evening-wide.jpg`: ışık ön ayarları (evening karesi son iki küçük düzeltmeden, stadyum pankartı ve uçak tavanından önce çekildi)
- `uretim-hatti.jpg`: gerçek Remotion çıktısı. Tek kompozisyonda 21 mekân, hareketli oyuncular, açılı kameralar (uçak tavanı düzeltmesinden önce)

Sayfa sırası, soldan sağa: banyo, balkon, çatı, berber, kahvehane, düğün, çarşı / köy, spor salonu, restoran, karakol, otobüs, uçak, sahil / kar, çöl, orman, lamba içi, uzay gemisi, buzdolabı, stadyum.

```sh
flock /tmp/sfs-render.lock node scripts/preview-mekan3.mjs deneme --only gym,beach --shots wide,close --t 1
```

Aynı klasördeki `tur1-*.png`, `tur2-*.png`, `tur3-*.png` ve `tur*-manifest.json` reddedilen eski sürüme aittir (yaklaşık 137 MB). Silinmedi; commit'e girmemeli.

## Doğrulama

- `npm run hybrid:test` geçti. Bu test yeni setleri çizmez, yalnız kayıt dosyasını üretir.
- `npm run assets:check` geçti.
- 21 set üretim hattında (`HybridDelivery`) 480 kare hatasız render oldu.
- Önizleme, oyuncu şeridine giren nesneleri ayrıca denetler; uyarı yok.

## Zayıf kalanlar

- **Lamba içi:** zengin görünüyor ama ilk bakışta "hazine odası" da denebilir. Lamba boynu yalnız geniş kadrajda okunuyor.
- **Uzay gemisi:** kaptan koltukları geniş kadrajda oyuncuların arkasında kalıyor.
- **Buzdolabı:** yakın planda soluk mavi duvar baskın; yer, süt kutusu ve ketçap görünürse anlaşılıyor.
- **Çöl:** yol tabelasının yazısı oyuncular standart yerdeyken kısmen kapanıyor.
- **Kral yakın planı:** taç kadrajı doldurduğu için 21 sette de mekân yalnız yan şeritlerden okunuyor. Set değil, kadraj sınırı.
- **Işık ön ayarları:** `evening`, `night` ve `dramatic` setleri karartmıyor, yalnız hafif sıcak ton veriyor. Üretim hattı `key` ve `fill` değerlerini setlere uygulamıyor; motor tarafında bir iş. Gece sahnesi için şimdilik `forest-night` kullanılmalı.

Kalite etiketi `prototype`; kullanıcı onayı yok. `asset-library/catalog.json` bu alanda düzenlenmedi: yeni etiket ve notlar `docs/katalog/mekan3.json` içinde, birleştirilmesi gerekiyor.
