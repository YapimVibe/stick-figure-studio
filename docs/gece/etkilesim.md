# Etkileşim teslimi

Reddedilen ilk sürümün koreografisi baştan yazıldı. 16 hareketin her biri artık hazırlık → darbe → tepki → toparlanma sırasını büyük beden eğimi, yer değiştirme, yere düşme, darbe efekti ve büyük aksesuarla oynar. API ve hareket adları aynı kaldı.

```js
const scene = StickScene.compile({
  actors: [
    {x: -120, flip: 1, style: {character: 'teyze'}},
    {x: 760, flip: -1, style: {character: 'genc'}}
  ],
  actions: [
    {id: 'terlik', action: 'interaction', motion: 'slipperThrow', actor: 0, to: 1},
    {id: 'tokat', action: 'interaction', motion: 'slapBonk', actor: 1, to: 0}
  ]
});
```

| Hareket | Süre (sn) | Ne olur |
|---|---|---|
| `slipperThrow` | 3.7 | Terliği çıkarır, gerilir, fırlatır; terlik yüze çarpar, karşıdaki sırtüstü düşer |
| `slapBonk` | 2.95 | Dev elle gerilip tokat atar, karşıdaki topaç gibi döner |
| `pushFall` | 3.5 | İki elle iter, karşıdaki uçup sırtüstü düşer |
| `chase` | 3.7 | Süpürgeyle sahnenin çevresinde kovalar |
| `hug` | 3.3 | Koşup sarılır, yerden kaldırır |
| `highFiveMiss` | 3.4 | Karşıdaki elini çeker, vuran yüzüstü düşer |
| `dragArm` | 3.9 | Kolu uzayan kişi yere düşer, sürüklenir |
| `carryBack` | 4 | Sırta atlar, taşıyan çöker |
| `whisper` | 3.2 | Kulağa eğilir, dinleyen şaşırıp ağzını kapatır |
| `tugOfWar` | 4.05 | İp gerilir, kopar, ikisi de oturur |
| `runCircles` (solo) | 3.8 | Halka çizerek koşar, başı döner |
| `hide` (solo) | 3.6 | Sandığın arkasına atlar, gözetler, geri siner |
| `sitEat` (solo) | 4 | Dev pizza dilimini yer, geğirir |
| `sleepJolt` (solo) | 3.9 | Çalar saatle yataktan fırlar |
| `packSuitcase` (solo) | 4.55 | Valizin üstünde zıplar, valiz patlar |
| `plugSocket` (solo) | 3.9 | Fişi takar, çarpılır, savrulur |

- Yan görünüş klip boyunca kendiliğinden açılır. Aksiyona `view: 'front'` ya da stile `view` yazılırsa o geçerli olur.
- Klipler verilen markada başlar ve biter. El temasları karakterin ölçülen boyuna göre hesaplanır.
- İki kişilik hareketlerde partner zorunludur. Elinde sahne aksesuarı olan aktör etkileşime giremez, `RangeError` verir.

## Araçlar

```
flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/interaction-sheet.cjs cikti.png
flock /tmp/sfs-render.lock node skills/stick-figure/engine/tools/interaction-sheet.cjs cikti.png --blind --even --cast telefon,sarjAleti --gap 1200 slapBonk hug
node skills/stick-figure/engine/tools/check-interactions.cjs
```

Kontakt sayfası en-boy oranını korur ve her klibi çizilen piksellere göre sıkı kadrajlar. `--blind` etiketleri gizler, `--even` eşit aralıklı kare alır.

## Görseller

- [round-6.png](etkilesim/round-6.png) son hâl, anahtar anlar
- [round-6-esit-aralik.png](etkilesim/round-6-esit-aralik.png) son hâl, etiketsiz, eşit aralıklı, 1200 birim mesafe
- [round-3.png](etkilesim/round-3.png), [round-4.png](etkilesim/round-4.png), [round-5.png](etkilesim/round-5.png) ara turlar
- [round-1.png](etkilesim/round-1.png), [round-2.png](etkilesim/round-2.png) reddedilen eski sürüm

## Eksikler

- `pushFall` temas karesi kısa hedefte kalabalık, itenin elleri yıldızın altında kalıyor.
- `whisper` sırasında dinleyenin saçı fısıldayanın ağzını kapatıyor.
- `chase` halkanın yanlarında iki karakter kısa süre üst üste biniyor.
- `runCircles` tek kareden değil, halka izi ve baş dönmesinden anlaşılıyor.
- `highFiveMiss` sırasında savrulan el bir an yüzü kapatıyor.
- `hide` sinerken el sandığın sol altından az görünüyor.
- `sitEat` ve `packSuitcase` ilk iki anahtar karesi birbirine yakın.
- Nesne aktörler yan görünüşü desteklemez, önden çizilir.
- Büyütülmüş açık el, mevcut el çizimi yüzünden kemikli görünüyor.

### El sıkışma

İki oyuncu yolun yarısına kadar yürür, elleri ortak bir noktada birleşir ve birlikte sallanır. Mesafe ne olursa olsun eller buluşur; `check-interactions.cjs` bunu ölçer.

```json
{"action":"interaction","motion":"handshake","actor":0,"to":1}
```

`greet` takma adı da kullanılabilir.
