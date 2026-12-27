# Karakter alanı 2 · genişletilmiş insan kadrosu

## Eklenenler

- 44 yeni insan preset'i eklendi. Baba ve dede varyantları, bakkal, muhtar, taksici, kurye, influencer, hırsız, polis, itfaiyeci, berber, düğün fotoğrafçısı, gelin, damat, sporcu, yüzücü, astronot, büyücü, korsan, ninja, iş kadını, hemşire, güvenlik, çaycı, emlakçı, spiker, kapıcı, üç komşu teyze, çocuklar, toddler ve antik roller dahil.
- 31 yeni renkli outfit, 12 şapka ve 10 saç kesimi eklendi. Her parça `StickWardrobe` kaydından seçilir.
- `views.js` yeni saçların profil ve sırt siluetlerini bağlar. Mevcut görünüm dönüşleri, temas çözümleri ve gag hareketleri aynı API ile çalışır.

## Kullanım

```js
{actors:[
  {x:-520,style:{character:'bakkal',view:'front',mood:'saskin'}},
  {x:520,style:{character:'influencer',view:'side',hat:'bucket',hair:'waves'}},
  {x:0,style:{character:'gelin',views:[{during:'git',view:'side'},{at:'don.start',view:'back',turn:.35}]}}
],actions:[{action:'gag',motion:'surpriseJump',actor:0}]}
```

Tek çizimde `drawDirectedStick(ctx,{character:'astronot',view:'back',t})` kullanılabilir. `view` değerleri `front`, `side` ve `back` ile Türkçe `on`, `yan`, `arka` eş adlarını destekler.

## QA kareleri

- [Karakter temas sayfası](karakter2/roles.png)
- [Parça temas sayfası](karakter2/parts.png)
- [Görünüm temas sayfası](karakter2/views.png)
- [İkinci tur rol sayfası](karakter2/roles2.png)

İki görsel turda ölçek, renk ayrımı, siluet ve profil/sırt okunabilirliği kontrol edildi. Gelin duvağı ikinci turda yüzü daha açık bırakacak şekilde daraltıldı.

## Doğrulama

- `check-wardrobe.cjs` geçti. 64 preset, 28 saç, 31 şapka ve 47 outfit çizildi.
- `check-views.cjs` geçti. Yeni parçalar tüm görünüm ve temas kontrollerinde çalıştı.
- `npm test` son turda çalıştırılacak. Başka alanların mevcut test notları raporda ayrıca belirtilecek.
