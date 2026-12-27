# Üretim testi

Kütüphane, beat sheet'ten gerçek hibrit render'a kadar denendi: 46 gag, 17 etkileşim, 45 mekân (gündüz ve gece), 17 efekt, eşya alma/verme/bırakma, yandan görünen ve elinde eşya taşıyan oyuncular, odak planları. Kareler tek tek incelendi, bulunan kusurlar düzeltildi.

Kanıt: `uretim-testi/` klasörü. `gag-etkilesim.jpg` son kodla alınmış karışık örnek, `kutuphane-63.jpg` her hareketin farklı karakter ve mekânla tepe karesidir.

## Bulunan ve düzeltilen kusurlar

| Kusur | Düzeltme |
|---|---|
| Hiçbir çizgi roman efekti çizilmiyordu | Çalışma zamanı `StickComicFx`'i dışa vermiyordu. Verildi, bütün efektler test edildi |
| Altyazı satır kırmıyor, sağdan taşıyordu | Kelimeler arasına gerçek boşluk, dengeli satır |
| Yakın plan yerdeki oyuncuyu, kuyruğu, buzdolabını kesiyordu | Kadraj artık gerçekten boyanan alana göre kuruluyor |
| Kaldırılan buzdolabının tepesi kesiliyordu | Tuval, kliplerin gerçekten boyadığı alana göre büyüyor |
| Tutulan simit gelinin duvağının arkasında kayboluyordu | Eşya, onu tutan elden hemen önce çiziliyor |
| Küçük eşya elden uzakta duruyor ya da yumruğun arkasında kalıyordu | Eşya elin üstüne ortalandı, küçükler büyütüldü |
| El sıkışmada eller buluşmuyordu | Hareket yeniden yazıldı, temas testi eklendi |
| Banka, mahkeme, asansör, market ve kanalizasyonda ayakkabılar zemine gömülüyordu | Set, oyuncuların altındaki yüzey kadar indiriliyor |
| Asansör duvarı buzdolabını, havuz şezlongu oyuncuların ayağını kesiyordu | Asansör genişletildi, şezlong yana alındı |
| Hanoi ofisinin masası oyuncuları örtüyordu | Set geriye alındı |
| Gece ışığında `hanoi-*` ve avlu neredeyse siyahtı | Bu setlere ayrı gece dengesi, genel gece biraz aydınlatıldı |
| İris geçişi kareyi tamamen karartıyordu | Açılan daire oldu |
| `rain`, `water` ve kamera `focus` doğrulamada reddediliyor ya da derlemede kayboluyordu | Doğrulayıcı ve derleyici düzeltildi |
| `flock … npm run bolum` kendini sonsuza dek bekliyordu | Kilit üst süreçteyse ikinci kez alınmıyor |

## 7a89416 sonrası commit incelemesi

- **`assets-report.mjs`:** eşleşmeyen varlıkları hiç göstermiyor, hareket ve eşyaların çoğunu kaçırıyordu. Yeniden yazıldı.
- **`bolum-report.mjs`:** beat içindeki mekân, ışık, kamera ve efekti görmüyordu. Artık derlenmiş bölümden okuyor.
- **`props-showcase`:** eşya turu olduğu halde kamera kuryede kalıyor, kurye eşyaları örtüyordu. Her eşyaya ayrı `insert` planı verildi.
- **Yağmur/su, odak, el sıkışma:** yarım kalmıştı, yukarıdaki tabloda.
- **Yan ve arka görünümler, `hybrid:library`:** gerileme bulunmadı. 63 hareketin hepsi geçti.

## Yeni araçlar

```sh
# Gerçek render'dan kare ve kontak sayfası (projects/<ad>/kareler/)
flock /tmp/sfs-render.lock node scripts/hybrid-frames.mjs test-gag1 test-int1@2.5,4 --every 1
# Mekânlarda oyun alanı ve zemin denetimi, 1 sn (hybrid:test içinde de var)
node scripts/check-sets.mjs
# Uzun test paketi üç parçada, yan yana
node scripts/test.cjs 1/3 & node scripts/test.cjs 2/3 & node scripts/test.cjs 3/3 & wait
```

## Hız

Render artık parçaların hepsi için tek paket kuruyor. Süreler ses dahil, bu makinede:

| Bölüm | Kare | Süre |
|---|---|---|
| `ornek-kisa` 720p, önce | 234 | 57 sn |
| `ornek-kisa` 720p, sonra | 234 | 31 sn |
| `ornek-kisa` 1080p, sonra | 234 | 41 sn |
| `props-showcase` 720p, sonra | 288 | 39 sn |

"Önce" ölçümü tek seferlik; o sırada makinede başka iş olup olmadığı kaydedilmedi.

## Kalanlar

- Yakın planda altyazı ayakların ve bacakların üstüne gelebiliyor. Yüz ve el açık kalıyor.
- `peekCorner` duvarı yakındaki partneri örter. Bu hareketi tek oyuncuyla ya da geniş aralıkla kullanın.
- Nesne karakterler kendilerini zeminde kırpıyor (`object-actors.js`), yatan şarj aletinin kablosu bu yüzden yarım kalıyor.
- `hybrid-courtyard` boş bir duvar ve zeminden ibaret; bölümde kullanmayın.
- Gece ışığında standart iç mekânların duvarı turuncu, dış mekânların göğü sarımsı kalıyor. Gece yerine akşam gibi okunuyor.
- Gag ve etkileşim sayfaları kare kare incelendi, baştan sona video olarak değil. Tam MP4 yalnız kısa bölüm ve eşya turu için alındı; hareket akıcılığı bu testte ölçülmedi.

## Kontrol

`npm test` (üç parça hâlinde), `npm run hybrid:test`, `test-bolum-compiler.mjs` ve `test-bolum-pipeline.mjs` son kodla geçti. Yeni mekân denetimi, eski asansör, şezlong ve zemin hataları geri konunca kırılıyor.
