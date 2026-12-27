# Hareket teslimi · 2. tur

16 hareket baştan yazıldı. Son halde `npm test` baştan sona geçiyor (çıkış kodu 0). Üç görsel tur ve bir son rötuş yapıldı.

## Kareler (`docs/gece/hareket2/`)
- `tepe-siluet.png`, `tepe.png`: her hareketin en okunaklı karesi, düz siyah ve renkli.
- `siluet-1/2.png`, `serit-1/2.png`: 8 karelik akış.
- `kiyafet.png`, `kiyafet-siluet.png`: 8 giyimli karakter, 64 kare.
- `sahne.png`: sabit kamerayla gerçek StickScene kareleri.

Yenilemek için: `flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/gag-sheet.cjs` (tek hareket: `<klasör> hareket:faint`). Eski `docs/gece/gag-strip.*` geçersiz.

## Ölçütler
| İstenen | Sonuç |
|---|---|
| Siluet | 120 çiftin en yakını `point`/`facepalm`, siyah alanları %24 farklı |
| Zıplama | Kalça 384 birim yükseliyor, kafa çapı 380 |
| Düşme | `faint`, `laughFall`, `slipFall`: gövde yaklaşık 81° dönüyor, kafa ve sırt yerde |
| Panik koşusu | Öne eğim yaklaşık 33°, iki ayak arası en çok 418 birim |
| Yalvarma | İki diz yerde, eller önde birleşik |
| Ayak kayması | 48 bin temas örneğinde 1e-8 birimin altında |
| Kopma | Uzuv boyu ve kökü her örnekte denetleniyor; 20 karakter × 16 hareket çiziliyor |

Yatış açısı tam 90° değil: büyük kafa yere değdiği için omuzlar hafif yukarıda kalıyor.

## Ne değişti
- `gag-motions.js`: yeni çözücü. Hazırlık, vuruş, bekleme, toparlanma.
- Kol: gag sırasında omuz açılıp yükseliyor, kol en çok 1,52 kat uzuyor, eller %28 büyüyor; kol yüzün ya da gövdenin önüne çizilebiliyor (`chars.js`, `wardrobe.js`, `sequence.js`).
- Gövde ve kafa esneyip basılıyor. `point` için uzun işaret parmağı var (`stage-scene.js`).
- Sabit kamera zıplama, düşme ve koşuya yer açıyor.
- Elde eşya varken gag oynarsa eşya elde kalıyor.
- Yeni test: `engine/tools/check-gags.cjs`, `npm test` içinde kendiliğinden çalışır.

## Düzeltilen iki eski hata
- `check-scene.cjs` "jump at task.start": test doğruydu. Yürüyüş dik bitiyor, masa işi 29 birim alçak başlıyordu. Karakter artık işe eğilerek giriyor, doğrularak çıkıyor. Test gevşetilmedi.
- `wardrobe.js` normal dışı bedenlerde diz ve dirseği ters büküyordu; düzeltildi. `docs/gece/karakter/` içindeki eski sayfalar bu yüzden güncel değil.

## Kullanım
```js
{action:'gag', motion:'faint', actor:0}                    // doğal süre
{action:'gag', motion:'faint', duration:6}                 // vuruş aynı hızda, yerde kalma uzar
{action:'gag', motion:'point', expression:'sinsi'}         // yüzü değiştir
{action:'gag', motion:'panicRun', to:1700}                 // koşup orada kalır
{action:'gag', motion:'tiptoeSneak', to:'masa'}            // masaya kadar sinsice
```
`to` verilmezse `panicRun` gidip geri döner, `tiptoeSneak` yerinde adımlar. Varsayılan süre artık harekete göre değişir (eskiden hep 1,8 sn): 1,5–3,8 sn. En iyi kareyi `GagMotions.peak(ad)` verir (0–1).

## Koordinatöre
- Hibrit, üretilmiş `legacy.mjs` dosyasını kullanır; yeni hareketler için yeniden üretilmeli. `hybrid/` klasörüne dokunmadım. Hibrit testi ayrı bir kopyada geçti, hibrit video karesi üretilmedi.
- `StageLayer.ts` üst sınırı `minY:-1320`. `surpriseJump` tepede yaklaşık -1400'e, şapkayla -1600'e çıkıyor; hibritte kafa kesilir. Sınır -1650 olmalı.

## Eksikler
- Oturma ve yatmada önlük, geniş şapka ve at kuyruğu zemin çizgisini biraz geçebiliyor.
- Düşen karakter klip sonunda ayağa kalkar. Yerde kalması için `duration` uzatılmalı.
- `facepalm` siluetinde el kafanın içinde kaldığı için hareket dirsek ve eğik baştan okunuyor.
