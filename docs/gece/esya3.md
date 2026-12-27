# Eşya 3

104 yeni çizgi eşya. `props-comic2.js`, `StickComicProps.extend` ile mevcut kütüphaneye eklenir. Toplam 176 eşya.

Senaryo taraması: `<senaryo-klasoru>/` içindeki 62 `K*-0*.md`. `döner` çoğu yerde fiil, `ayna` bazı dosyalarda başka sözcüğün içinde; gerçek görsel ihtiyaçlar ayrı tutuldu. Sahip listesi (simit, çay bardağı, döner, baklava, karpuz, scooter, bisiklet, otobüs, uçak, tekne…) kütüphanede yoktu.

## Eklenenler

- Yemek/içecek: `simit cay doner baklava karpuz ayran kebap lahmacun borek dondurma kahve gazoz sise elma muz peynir balikizgara tost yumurta lokum`
- Ev: `utu sabun disfircasi tuvaletkagidi sunger aski ayna mum copkutusu havlu catal vazo`
- Alet: `tornavida ingiliz testere pense metre boyafircasi kurek balta halat merdiven`
- Araç (`car` zaten vardı): `scooter bisiklet otobus ucak tekne kamyon motosiklet`
- Müzik: `keman piyano zurna ney saz korna`
- Ofis/okul: `zimba hesap pano yazici klavye mouse sirtcantasi cetvel silgi tahta kure karne`
- Düğün/hastane/hayvan: `yuzuk buket dugunpastasi kadeh mendil altin stetoskop siringa bandaj ilac termometre sedye kemik tasma mamakabi kafes`
- Para/hazine/teknoloji: `cuzdan kumbara elmas kulce hazine makbuz tablet usb pil televizyon uydu`
- Senaryo eksiği: `yagsisesi yangintupu baston pankart testi kilit terazi kalkan cansimidi kimlik`

## API

```js
StickComicProps.draw(ctx, 'simit', {x: 540, y: 980, s: 1.6});
StickComicProps.draw(ctx, 'cay', {x: 400, y: 1100, s: 1.5, t: 0.4});
const [gx, gy] = StickComicProps.grip('keman', {x: 420, y: 1200, anchor: 'grip'});
```

`index.html` sırası: `props-comic.js` sonra `props-comic2.js`.

## Kareler

- `docs/gece/esya3/tur3-kontakt.png`
- `docs/gece/esya3/tur3-telefon.png`
- `docs/gece/esya3/tur3-elde.png`

Üç görsel tur. İlk turda döner kutu gibiydi, keman/saz aynı siluetti, uçak balığa benziyordu, kumbara ve stetoskop zayıftı. İkinci turda bunlar yenilendi. Üçüncü turda uçak kanadı büyütüldü, keman ve saz tutuşu sapa alındı.

Yeniden: `flock /tmp/sfs-render.lock node docs/gece/esya3/sheet.cjs 3`

## Test

- `check-comic2.cjs`: 104 yeni eşya çizilir, tutma noktası `anchor:'grip'` ile elde durur.
- `check-comic.cjs`: kütüphane 176 eşya.
- `npm run assets:check`: geçti (`catalog.json` dokunulmadı; kayıtlar `docs/katalog/esya3.json`).
- `npm test`: `check-comic` ve `check-comic2` geçti. Paket `check-views.cjs` içinde durdu: `views.js:567` `hat.front is not a function`. Bu dosyalar bu işin alanı değil.

## Eksikler

- `scripts/gallery.mjs` hâlâ yalnız `props-comic.js` yükler; yeni eşyalar galeri kontakt sayfasında yok. Galeri başka alan.
- Hibrit çalışma kopyası için `build-hybrid-runtime.mjs` koordinatörde yenilenmeli.
- `ney`, `termometre`, `usb` telefon boyunda ince kalıyor; siluetleri yine de ayrılıyor.
- Tren, otobüs içi, düğün duvağı yok. `car` eski pakette.
