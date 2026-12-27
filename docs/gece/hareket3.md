# Hareket teslimi · 3. tur: 30 tek kişilik gag

`gag-motions.js` içine 30 yeni hareket eklendi; toplam 46 oldu. Eski 16 hareketin adı, süresi ve çizimi aynı. Yeniler hazırlık → darbe → tepki → toparlanma sırasını kendi büyük eşyalarıyla oynar. İnsan, eşya ve yaratık oyuncuların hepsinde çalışır.

```js
{id:'s', action:'gag', motion:'spitTake'}                // doğal süre, görünüm kendiliğinden yan
{action:'gag', motion:'halay', duration:8}               // dans uzar, hızlanmaz
{action:'gag', motion:'knockDoor', view:'front'}         // görünümü değiştir
{action:'gag', motion:'salute', expression:'sinsi'}      // yüzü değiştir
```

Ses ve kesme için ipuçları: `s.anticipation`, `s.hit`, `s.reaction`, `s.settle` (`scene.cues`). En okunaklı an: `GagMotions.peak(ad)`.

| Hareket | Süre (sn) | Görünüm | Ne olur |
|---|---|---|---|
| `eatHungrily` | 3.5 | yan | But yutulur, kemik omuzdan geriye atılır, karın ovulur |
| `spitTake` | 3.4 | yan | Kupadan içer, duyduğuna inanamaz ve püskürtür |
| `sneezeLaunch` | 4.1 | yan | Üç kez gerilir, hapşırıkla geriye uçup sırtüstü düşer |
| `sweepFloor` | 3.6 | yan | Tozu halının altına süpürür, halı kabarır |
| `halay` | 3.4 | ön | Mendil sallar, davul eşliğinde zıplar |
| `bellyDance` | 3.4 | ön | Pullu kemerle kalça atar |
| `robotDance` | 3.4 | ön | Kesik kesik pozlar, tepede yanıp sönen anten |
| `flossDance` | 3.2 | ön | Kollar kalçanın iki yanına savrulur, yüz donuk |
| `pushUpFail` | 4.6 | yan | Titreyerek iner, yere yapışır, beyaz bayrak çeker |
| `phoneScroll` | 3.4 | yan | Kamburlaşıp kaydırır, gördüğüyle beyni patlar |
| `selfie` | 3.3 | ön | Üç poz, üç flaş; sonucu görünce yüzü ekşir |
| `pray` | 3.6 | yan | Diz çöker, bulut açılır, sonra ışık söner |
| `binoculars` | 3.5 | yan | Etrafı tarar, dürbün uzar, havaya sıçrar |
| `sleepStanding` | 4.2 | yan | Öne devrilecek kadar eğilir, balon patlar, irkilir |
| `carryOverhead` | 4.7 | ön | Kasayı kaldırıp taşır, altında ezilir |
| `liftFail` | 4.5 | ön | Halter kıpırdamaz, eli kayar, geriye uçar |
| `bow` | 2.8 | yan | Yerlere kadar eğilir, güller yağar |
| `salute` | 2.8 | ön | Topuk vurup selam durur, madalyalar belirir |
| `knockDoor` | 4.7 | yan | Önce kibar, sonra öfkeli çalar; kapıyla birlikte devrilir |
| `peekCorner` | 4 | ön | Duvarın önce bir, sonra öbür yanından bakar |
| `shiverFreeze` | 4.4 | ön | Titrer, buz kalıbına döner, buz çatlar |
| `meltHeat` | 4.4 | ön | Güneş altında su birikintisine dönüşür |
| `jumpJoy` | 3.1 | ön | Topuklarını havada çarparak zıplar |
| `kickHurt` | 4.2 | yan | Kayaya vurur, şişen ayağını tutar ve ağlar |
| `slowClap` | 3.8 | yan | Bıkkın yüzle ağır ağır alkışlar |
| `duckExplosion` | 4.3 | yan | Yere atlar, bomba patlar, başına saksı düşer |
| `umbrellaWind` | 4.4 | yan | Şemsiye ters döner, onu havaya kaldırır |
| `airGuitar` | 3.8 | ön | Dizlerinin üstünde kayarak süpürge çalar |
| `hammerThumb` | 4.2 | yan | Çiviyi ıskalar, başparmağı balon gibi şişer |
| `yawnStretch` | 3.4 | ön | Kocaman esneyip gerinir, uykusu geçmez |

## Kareler (`docs/gece/hareket3/`)
- `tur-1.jpg`, `tur-2.jpg`, `tur-3.jpg`: üç tur, 12 farklı insan karakter.
- `siluet.jpg`: her hareketin en okunaklı anı, düz siyah.
- `esyalar.jpg`, `yaratiklar.jpg`: 10 eşya ve 13 yaratık oyuncuyla aynı hareketler.

Yenilemek için: `flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/solo-gag-sheet.cjs <çıktı.jpg> [--shape] [--hit] [--cast kedi,telefon] [hareket ...]`

## Üç tur
1. Kalkan kollar yüzü kapatıyordu, eşya tutan eller çift çiziliyordu, telefon görünmüyordu, çekiç zeminin altına düşüyordu.
2. Bunlar düzeldi. Asker selamında kol yüzün önünden geçiyordu, müzik notaları mendile biniyordu, dans başında eller yere değiyordu.
3. Bunlar da düzeldi. Geniş gövdeli eşyalarda uzak kol yüzün önünden geçiyordu, artık arkadan geçiyor. Bu turdaki ölçüm gözle kaçan üç hatayı da buldu: kollar klip başında ve sonunda tek karede yaklaşık 61 birim atlıyordu, bazı ayaklar yerde kayıyordu, bazı eşya ve yaratıklarda omuz tek karede yer değiştiriyordu. Üçü de giderildi.

## Ölçütler (`check-gags.cjs`, yaklaşık 15 sn)
| Denetlenen | Sonuç |
|---|---|
| Siluet | En yakın çift `wave`/`salute`, siyah alanları %37 farklı (sınır %20) |
| Ayak kayması | 119 bin temas örneğinde en çok 0,012 birim |
| Klip başı ve sonu | En çok 0,0004 birim fark |
| Süre | Doğal, 2,3 sn uzun ve %40 kısa halleri atlamasız |
| Çizim | 30 hareket × bütün insan, eşya ve yaratıklar × 6 an; hepsi sabit kameranın içinde |

`npm test`: baştan sona geçti (çıkış kodu 0, yaklaşık 2 dk).

## Ortak dosyalardaki küçük ekler
- `scene-plan.js`: ipuçları, boş el denetimi, kendiliğinden yan görünüm.
- `scene-motion.js`, `stage-scene.js`: gag eşyalarını çizme; sabit kamera oyuncunun türüne göre yer açıyor.
- `interactions.js`: çözücü solo gaglara açıldı. **İki kişilik 16 etkileşimi de etkileyen bir düzeltme var:** onların kolları da klip başında ve sonunda 60-160 birim atlıyordu (iki etkileşim ve üç bedende ölçüldü), artık yumuşak geçiyor. `check-interactions` geçiyor. `docs/gece/etkilesim/` kareleri yeniden üretilmedi.

## Koordinatöre
- Hibritte kullanmak için `legacy.mjs` yeniden üretilmeli. `hybrid/` klasörüne dokunmadım, orada denemedim.
- Hibrit sahne sınırları geniş eşyaları kesebilir. En yükseği `umbrellaWind` (yaklaşık -2060), en genişleri `sneezeLaunch`, `umbrellaWind` ve `knockDoor`.
- `asset-library/catalog.json` dosyasına dokunmadım; kayıtlar `docs/katalog/hareket3.json` içinde.

## Eksikler
- Yeni gaglar iki eli de kullanır. Oyuncunun elinde eşya varsa `RangeError` verir; önce eşya bırakılmalı.
- Eşya ve yaratıkların yan görünümü yok, hepsi önden çizilir. `pray`, `slowClap` ve `sweepFloor` onlarda daha az okunur.
- Kısa kollu bedenlerde (bebek, balık) kol eşyaya yetişmek için belirgin uzar. Keçide `sweepFloor` sırasında kol yüzün önünden geçer.
- `eatHungrily` ısırırken but yüzün bir kısmını kapatır.
- `sneezeLaunch`, `duckExplosion` ve `umbrellaWind` çok yer kaplar; sabit kamerada karakter küçük kalır, yakın plan önerilir.
- Çaydanlığın kulpu `peekCorner` duvarının arkasından biraz görünür.
- Hareketler karelerden incelendi, video olarak izlenmedi. Ses eklenmedi.
