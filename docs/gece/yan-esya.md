# Canlı eşya ve yaratık · yan ve arka görünüş

`object-actors.js` ve `creature-actors.js` artık insanlarla aynı `view` / `views` API'sini kullanır. `view` verilmezse veya `front` ise eski çizim aynen kalır.

## Kullanım

```js
{x:-400, style:{character:'telefon', view:'side'}}
{x:450, style:{character:'kedi', views:[
  {during:'git', view:'side'},
  {at:'bak.start', view:'back', turn:.4},
  {during:'don', view:'side', heading:-1}]}}
drawStick(ctx,{character:'buzdolabi', view:'back', x:540, y:1500, s:900, t})
```

- `front | side | back` ve Türkçe adlar (`yan`, `profil`, `arka`, `sirt`) `views.js` ile aynıdır.
- `heading:-1` yürüyüş yönünün tersine bakar. Ayak tabanı yerinde kalır; profilde ayakkabı ve pati öne döner, arkadan ters çevrilir.
- Gag ve etkileşim klipleri `scene-plan.js` içinde kendiliğinden `views:[{during:id,view:'side'}]` ekler. Yazılmış `style.view` bunu ezer. Telefon eğilmesi, dolap kapısı, kedi telefonu, köpek süpürme bu yüzden profile döner.
- Mağara ailesi zaten insan iskeletinde döner. Sopa her görünüşte sırtta kalır.

## Ne çizilir

- **Eşya:** yandan kalınlık (telefon ince dilim, dolap kapı kenarı, çaydanlık emzik). Yüz tek gözlü profile iner. Arkada yüz yoktur; kamera, bobin, kulp, tekerlek arkadan okunur.
- **Hayvan:** kedi, cin, hayalet, bebek, robot, uzaylı, canavar gerçek profile geçer. Köpek, keçi, güvercin ve balık önden zaten yana bakar; yan görünüş aynı yönü korur, arka görünüş sağrı, kuyruk ve ensedir. Gaga, burun ve sakal arkada çizilmez.
- Elindeki bavul yan ve arkada elde kalır.

## Kareler (`docs/gece/yan-esya/`)

`esya`, `yaratik`, `yakin`, `yuruyus`, `gag`, `tasima`, `donus`, `yon`, `magara`.

Yenilemek için:
`flock /tmp/sfs-render.lock node docs/gece/yan-esya/kontakt.cjs [sayfa…]`

## İki tur

1. İlk çizimde yaratık `look` tablosu boş kalıyordu; kedi dönüşü önde duruyordu. Köpek, keçi ve güvercin arkası hâlâ burun ve gaga gösteriyordu. Balık arkası yan balıktı. Bunlar bağlandı ve arka baş/gövde yeniden çizildi.
2. Dolap ve süpürge yanı düz levhaydı; kapı kenarı ve ikinci tekerlek eklendi. Balık arkası kuyruk kameraya bakacak şekilde büyütüldü. Yakın kesitte telefon, kedi, köpek sağrısı, keçi ensesi ve mağara profili okunuyor.

## Doğrulama

- `check-objects.cjs` ve `check-creatures.cjs`: önden piksel aynı; her ad için yan ve arka önden ve birbirinden farklı; takma adlar görünüşte de aynı; gag otomatik yanı değiştirir; yan/arka sahnede tutuş ve taban kayması yok.
- Yan/arka tutuş kayması 1e-12 altı.

## Eksikler

- Köpek ve keçi dört ayak üstünde yatay durduğu için arka görünüş hâlâ uzun bir gövde gösterir; sağrı ve ense okunur, tam karşıdan popo değildir.
- Balık arkası sade bir gövde + kuyruktur; öndeki taç ve yanak yoktur.
- Eşya profil yüzü önden küçüktür; dolap ve süpürge yanında tek göz seçilir, telefon boyunda zayıf kalabilir.
- Kameraya doğru veya kameradan uzağa yürüyüş yok; arka görünümde yürüyüş yana gider. Bu sınır insanlarda da duruyor.
