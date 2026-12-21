# Kanal koduyla sahne kurma

`npm run new` ile açılan projelerde kanal kodu bir planın hareketini, renklerini ve olay zamanlarını seçer. Bölümdeki diğer planları senaryoya göre çiz. Önce ilgili planı bir kez derle. Her karede aynı planın `draw` işlevine o planın yerel saniyesini ver. Aşağıdaki örnek `web/scene.js` için tek başına çalışır.

```js
const WORDS=[];
const plan=StickChannels.compile('K03');
const SHOTS=[{start:0,end:plan.duration,tr:'cut',
  draw(ctx,lt){plan.draw(ctx,lt)}
}];
```

`plan.cues` saniye cinsindendir. Filmdeki zamana geçmek için plan başlangıcını ekle. `plan.sample(lt)` çizim yapmadan durumu verir. `plan.draw(ctx,lt,(c,source,state)=>{ ... })` çağrısındaki son işlev kendi dekorunu ve ek oyuncuları çizer. Bu işlev varsayılan arka planı değiştirir. Donma ve geri sarma boyunca dekoru, oyuncuyu ve kamerayı `source` ile sür. `state.t` sayaç gibi ilerlemesi gereken öğeler içindir. Çizim alanı 1080 × 1920, hız 30 kare/sn.

| Kod | Hazır hareket veya katman | Sahneyi kurarken |
| --- | --- | --- |
| K01 | Sarı vurgulu karar anı, isteğe bağlı üstten saha | `choices`, `answer` ve pozisyon için `pitch` ver |
| K02 | Desteden üç kartı sırayla masaya dizme | Adımları `first`, `second`, `third` ile eşleştir |
| K03 | Kasa çarkını kavrama, çevirme ve bırakma | `grasp`, `turn`, `reverse`, `stop`, `release` |
| K04 | Alarm ışığı, ahizeyi kaldırma, dinleme ve yerine koyma | `listen` ile `lower` arasında kulak teması sürer |
| K05 | Arşiv çerçevesi, soldan sağa beliren isim | `name` ver. Fotoğraf alanını x 83–997 ve y 239–1253 içinde çiz |
| K06 | Sıcak lamba ve masadan nesne alma | Varsayılan mektup. `pickup.item` için `parcel` veya `vial` da kullanılabilir |
| K07 | Mavi ve turuncu karar anı, isteğe bağlı su hareketi | `choices`, `answer` ve su sahnesi için `swim` ver |
| K08 | İsteğe bağlı geri sarma ve kırmızı kalemle hatayı daireye alma | `rewind` saniyesi boyunca önceki çizimi `source` ile geri oynat |
| K09 | Yanan ampul ve patlama sonrası düşen parçalar | `burst` patlama anıdır |
| K10 | Mavi ve kırmızı bölünmüş ekran, iki seçenek | `choices` ve `answer` ver |
| K11 | Projektör taraması | Kaçış sahnesini ışığın altında çiz |
| K12 | Şişeye yaklaşma, kaldırma, inceleme ve bırakma | `pickup.steps` ve `pickup.hold` ile süreyi ayarla |
| K13 | Karakterin omuz hareketini izleyen küçük mor iç ses | Karakter 0, iç ses 1 |
| K14 | Zeminde çizilen sınır ve iki renkli zemin | `borderX` ile sınırı konumlandır. Haritayı ayrıca çizmek gerekmez |
| K15 | Özel isimden sözcüğe geçiş | `name` zorunlu. `word` verilmezse Türkçe küçük harfe dönüştürülür |
| K16 | Bir noktadan diğerine üç jeton aktarımı | `arrivals` varış zamanlarını verir. İki ucu sahneye göre etiketle |
| K17 | Karanlıkta sıcak ışık, ardından rengin geri gelişi | `state.color` 0'dan 1'e gider |
| K18 | Tokmak vuruşu veya belgeye mühür | `stamp:true` mührü seçer. `strike` temas anıdır |
| K19 | Aynı beş karakterle konuşma ve dinleme | `cast.actors` sırasını bölümler arasında koru |
| K20 | Klaket, iki kişilik karşılıklı konuşma | `take:1` kaçamak, `take:2` sert, `take:3` net. Her prova için ayrı plan oluştur |

## Pozisyonu ve kararı aynı saate bağla

```js
const plan=StickChannels.compile('K01',{
  choices:['Seçenek A','Seçenek B'],answer:1,freezeAt:1.4,
  pitch:{players:[
    {id:'ilk',team:0,number:8,path:[[0,[21,37]],[1.4,[39,47]]]},
    {id:'son',team:0,number:9,path:[[0,[58,52]],[2,[83,67]]]},
    {id:'çizgi',team:1,number:5,path:[[0,[71,73]],[2,[62,61]]]}
  ],ball:[[.7,'ilk'],[2,'son']],guides:[{id:'çizgi',start:1,end:2.2}]}
});
```

Konumlar saha genişliği ve yüksekliğinin yüzdesidir. Oyuncu koduyla verilen pas noktası o oyuncunun belirtilen zamanda bulunduğu yerdir. Üç saniye boyunca sahne durur. Yanıt 0 için A, 1 için B görünür. Doğru seçeneği doğrulanmış senaryodan al. Motor kural kararı vermez. Ses üretmez. Düdük ve sayaç efektleri için `plan.cues.freeze`, `ticks` ve `answer` zamanlarını kullan.

K07'de `swim:{x:540,y:1040,s:640,physics:{move:'signal',drift:24}}` eklenebilir. `tread` su üzerinde kalma, `stroke` yüzme ve `signal` el kaldırma hareketidir. Y değeri ortalama su seviyesidir. Tek başına `StickWater.draw(ctx,{t:lt,physics:{move:'stroke'}})` da çalışır. `speed` ve `drift` saniyede karakter ölçeğinin binde biri cinsindendir.

## Rol, bakış ve ağız hareketi

```js
const plan=StickChannels.compile('K19',{speech:{
  voices:{ANLATICI:null,YÖNETİCİ:0,KOMŞU:2},
  roles:[{voice:'ANLATICI'},{voice:'YÖNETİCİ',action:'ask',to:2},{voice:'KOMŞU'}],
  lines:[{s:0,e:1},{s:1,e:2,words:[{s:1.1,e:1.6,w:'Neden'}]},
    {s:2.2,e:3.6,beats:[[.3,.12,28],[.76,.15,36]]}]
}});
```

`roles` ve `lines` bire bir aynı sırada olmalı. Ses adını oyuncu numarasıyla eşleştir. Görünmeyen anlatıcıyı `null` yap. Satırlar çakışmamalı. K20'de zamanlar klaketten sonraki konuşmaya göredir. `speech.origin` satır başlangıçlarından çıkarılır. Sözcük zamanları satırlarla aynı saat üzerindedir. Hece vurguları `beats` ise satıra göre [tepe saniyesi, yarı süre, açıklık] biçimindedir. Öncelik elle verilen vurgulardadır. Sözcük zamanlarından çıkarılan ağız hareketi yaklaşık bir ritimdir. Zamanlar yoksa örnek ritim kullanılır. Sessiz ağız için `beats:[]` ver.

Doğrudan `turns:[{actor:0,start:0,duration:1.6,action:'ask',to:1}]` da kullanılabilir. Jestler `ask`, `point`, `explain`, `shrug` ve `laugh`. Yüzleri ve kıyafetleri `cast.actors` ile özelleştir.

## Nesne çizimini değiştirme

Masa hareketlerini tek başına `StickDeskArt.draw(ctx,{x:380,y:1350,s:795,t:lt,physics:{action:'dial'}})` ile çağır. Yeni dekor ve nesne çizimleri için üçüncü argümana `drawSet(c,p,flip)` ve `drawObject(c,p,flip)` ver. Kanal planında aynı işlevler `art` altına girer. Nesne kavrama noktası `p.socket`, kalem ucu `p.tip`, çark merkezi `p.center`, ahizenin kulak noktası `p.ear`. Zemin y=0 ve ölçek 1000. Aynalama için `actor.flip:-1` kullan. Kamerayı oyuncuya ve nesneye birlikte uygula.

Test için repo kökünde `node skills/stick-figure/engine/tools/check-channels.cjs` çalıştır.
