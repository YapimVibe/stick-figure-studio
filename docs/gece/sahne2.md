# Sahne 2 · hibrit mekân ve kamera kalite raporu

## Uygulama

- On sözleşmeli mekânın tamamı hibrit kayıt defterinden `buildLocation('location.*', THREE)` ile çözülüyor. Her biri mevcut `StageLayer`, temas masaları ve kamera yöneticisiyle aynı gerçek `teyze` ve `kral` karakterlerini kullanıyor.
- Geniş, orta, yakın, iki-şot, insert ve reaction kadrajlarının dikey güvenli alanı test ediliyor. Geniş planda set zemini ve arka duvarı 9:16 çerçeveyi dolduruyor.
- Ayak temas blob'u koyulaştırıldı ve büyütüldü. 720p altyazı 46 px kalın, konturlu, kutusuz ve alt güvenli alanda duruyor. 1080p karşılığı 62 px.
- Demo artık belirgin biçimde farklı iki karakter kullanıyor. Teyze çiçekli başörtüsü ve önlükle şaşkın tepki veriyor. Kral taç ve sakalla gururlu/kahkahalı tepki veriyor.

## Görsel kontrol turları

İlk referans turu eski iş odası çıktısıydı. İkinci turda on mekânın her biri geniş/orta/yakın karelerle yeniden üretildi. Kontakt sayfalarında boş bant, yarım saat veya saksı, kesilen dekor ve düz kaya/cephe yüzeyleri kontrol edildi. Sokak, park, mağara ve Roma ikinci turda derinlik, zemin dokusu, gökyüzü/cephe katmanı ve bitki/taş dağılımıyla düzeltildi.

- İkinci tur kontakt sayfası 1: `/tmp/sfs-sahne/qa/tur2/contact-1.jpg`
- İkinci tur kontakt sayfası 2: `/tmp/sfs-sahne/qa/tur2/contact-2.jpg`
- İş odası geniş/orta/yakın kontrolü: `/tmp/sfs-sahne/qa/workroom1/hybrid-workroom-wide.png`, `/tmp/sfs-sahne/qa/workroom1/hybrid-workroom-medium.png`, `/tmp/sfs-sahne/qa/workroom1/hybrid-workroom-close.png`
- Son demo kontakt sayfası: `/tmp/sfs-sahne/final/contact.jpg`
- Son altyazı kontrol karesi: `/tmp/sfs-sahne/final/caption.png`

Her mekânın tekil kareleri `/tmp/sfs-sahne/qa/tur2/` altında `living-room`, `kitchen`, `bedroom`, `apartment-stairwell`, `city-street`, `park`, `classroom`, `office`, `cave` ve `ancient-rome` önekleriyle bulunuyor. Her önek `wide.png`, `medium.png` ve `close.png` içeriyor.

## Son demo çıktısı

- Video: `projects/hybrid-demo/hybrid-out/20261227T063917/hybrid.mp4`
- 480 kare, 720×1280, 30 fps
- Render manifest: `projects/hybrid-demo/hybrid-out/20261227T063917/render-manifest.json`

## Doğrulama

`npm run hybrid:test` geçti. Test 961 zaman örneğinde 761 el-temas, 6880 ayak temas, 36 çift-el örneği, altı kamera tipinin kadraj yüksekliği ve on mekân kaydını doğruluyor.
