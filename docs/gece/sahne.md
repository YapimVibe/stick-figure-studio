# Sahne teslimi

Hibrit dikey sahne artık kamera yöneticisi, temas gölgeleri, yerleşik ışık ön ayarları ve kayıtlı mekân seçimiyle çalışıyor.

- `hybrid/src/hybrid/camera.mjs` wide, medium, close, two-shot, insert ve reaction planlarını karakter, el ve nesne sınırlarından otomatik çerçeveliyor. `transition: 'glide'` yumuşak kayma, varsayılan geçiş sert kesme, `impacts` darbe sarsıntısı üretir.
- Kamera kadrajı 9:16 yüksekliğini hedefler. Orta ve yakın planlarda karakter yüzü ve eller güvenli iç boşlukla kalır. Altyazı 1–2 kelimelik küçük gölgelendirilmiş metindir.
- `StageLayer` ayak altı temas blob'larını günceller. Zemin ve gölge 3D dünya ile aynı `worldPoint` ölçeğindedir.
- `lighting` için `day`, `evening`, `night` ve `dramatic` ön ayarları vardır. Grade ve bloom post zincirinde etkindir.
- Test etiketi ve başlık rozeti `showCues:false` ve `showTitle:false` ile varsayılan kapalıdır.
- `resolution:'720p'` 720x1280, `resolution:'1080p'` 1080x1920 üretir.

Kamera örneği

```js
{
  location: 'location.hybrid-workroom',
  resolution: '1080p',
  lighting: 'evening',
  shots: [
    {at: 0, type: 'wide'},
    {at: 'give.start', type: 'two-shot', actors: [0, 1], transition: 'glide', duration: .5},
    {at: 'give.contact', type: 'insert', prop: 'letter'},
    {at: 9.65, type: 'reaction', actor: 1}
  ],
  impacts: [{at: 'give.contact', strength: .42, duration: .3}]
}
```

Mekân modülü sözleşmesi `docs/gece/sahne-arayuz.md` içindedir. Her modülün varsayılan dışa aktarımı `{id, build(THREE) => {group, lights?, floorY, stage:{width,depth}, update?(t)}}` verir. `location.*` kimliği `buildLocation` kayıt defterinden çözülür.

Kontrol kareleri

- Referans kontakt sayfası: `/tmp/sfs-sahne/referans.jpg`
- İlk tur kontakt sayfası: `/tmp/sfs-sahne/tur1/contact.jpg`
- İkinci tur kontakt sayfası: `/tmp/sfs-sahne/tur2/contact.jpg`
- İkinci tur video: `projects/hybrid-demo/hybrid-out/20261226T220420/hybrid.mp4`
- 1080 doğrulama karesi: `projects/hybrid-demo/hybrid-out/1080-check.png`

Eksik kalan test notu: kök `npm test`, başka bir ajanın henüz eklemediği `skills/stick-figure/engine/template/web/wardrobe.js` dosyası nedeniyle mevcut `check-approach.cjs` assertion'ında duruyor. Hibrit temas testi `npm run hybrid:test` başarıyla tamamlandı.
