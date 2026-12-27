# Dikey diyaloglar için Canvas 2D karakterleri

Repo kökünde, Playwright ve Chromium kuruluysa `node dizi/galeri.mjs` çalıştır. Yedi kontrol sayfası `dizi/galeri/` altına yazılır. Başka klasör için komutun sonuna yolu ekle. `node dizi/sina.mjs` çizim sırasını, eski karakter kodlarını, poz geçiş uçlarını ve ağız kontrollerini sınar. İki komut da `CHROME` ortam değişkenini destekler.

## Sahneye bağlama

`rig.js` dosyasını klasik script olarak sahne kodundan önce yükle. Eski yerel `person` tanımını aşağıdaki bağla değiştir. Zaten konum ve ölçek uygulayan çağrıyı koru.

```js
const person = DiziRig.person;

function portre(c, t, open) {
  c.save();
  c.translate(540, 650);
  c.scale(1.05, 1.05);
  person(c, 'R', {
    t, open, mood: 'doubt', look: [.6, -.1], tilt: -.05,
    previousArms: 'rest', arms: 'finger', poseMix: t / .3,
    style: {cloth: '#36526d', glasses: 'round'}
  });
  c.restore();
}
```

`R/N/S/K` sırasıyla Ferit, Hasan, Elif ve Merve'yi seçer. `DiziRig.draw` aynı işlevdir. Eski sahne kendi `CAST` verisini zaman hesabında kullanıyorsa onu koru. Baş merkezi (0, 0), yüz eni yaklaşık 400, gövde altı y ≈ 1170. Bu bir üst gövde çizimidir. Aynalama için dışarıda negatif X ölçeği uygula.

- `t` saniyedir. `open` ve `blink` 0–1 aralığında açıklık ve kırpma miktarıdır. Açıkça verilen `open: 0` ağzı kapatır. `viseme` için neutral, wide, round, teeth veya closed kullan. `noBlink` otomatik kırpmayı, `still` nefes hareketini durdurur.
- `look: [x,y]` yerel eksenlerde −1…1 aralığındadır. Sağa ve aşağı pozitif. `yaw` yüz ayrıntılarını hafifçe kaydırır. `tilt` radyan, `headX` sahne ölçeğinden önceki yatay kaymadır.
- `previousArms` ile `arms` arasında `poseMix` 0'dan 1'e gider. Dirsek ve omuz açıları geçiş yapar. Parmak şekli geçişin ortasında değişir.
- `prop` tutan kolu belirler. phone, tea, keys ve bread yerel sağda, paper, contract, ledger, folder ve folder2 iki elde durur. Örneğin `{arms:'desk', prop:'tea'}` diğer eli masada tutar. Eşyayı alma ve bırakma için ayrı sahne zamanlaması gerekir.

## Kendi karakterin

İsimleri `Object.keys(DiziRig.CAST)`, ifadeleri `Object.keys(DiziRig.MOODS)`, pozları `Object.keys(DiziRig.POSES)`, eşyaları `DiziRig.PROPS` verir. `style` seçilen karakterin yalnızca verilen alanlarını değiştirir. Yeni bir rolü projede tek yerde tanımlayabilirsin.

```js
DiziRig.CAST.Selma = {
  ...DiziRig.CAST.Elif,
  face: 'oval', hair: 'bob', color: '#472433', skin: 'bugday',
  outfit: 'stripe', cloth: '#467598', accent: '#d46850',
  glasses: 'square', band: true, build: .98
};
```

| Alan | Seçenekler |
| --- | --- |
| face | square, pear, round, heart, oval, long |
| skin | bal, bugday, esmer, gul |
| hair | part, brush, bald, curls, tuft, wave, bob, bun, crop |
| beard | anchor, walrus, pencil, shade, full |
| glasses / hat | round, square / cap, flat |
| scarf | Başörtüsü için renk. Şapka ve saç kesimini örter. |
| outfit | suit, vest, work, hoodie, jacket, blouse, stripe, cardigan |

Aksesuarı kaldırmak için `null` ver. `build` gövde enini çarpar. Hazır karakterlerde yaklaşık 0.9–1.15 kullanılır. Telefonla aşırı baş kayması gibi kolun erişemediği hedeflerde çizici `RangeError` verir.
