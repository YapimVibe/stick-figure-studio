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
| K06 | Mektup alma, para iadesi veya karneyle ekmek alma | Tezgâh için `performance.exchange`, tek oyuncu için `pickup` seç |
| K07 | Mavi ve turuncu karar anı, kulaç izleri ve ağır çekim | `choices`, `answer` ve su sahnesi için `swim` ver |
| K08 | İsteğe bağlı geri sarma ve kırmızı kalemle hatayı daireye alma | `rewind` saniyesi boyunca önceki çizimi `source` ile geri oynat |
| K09 | Yanan ampul ve patlama sonrası düşen parçalar | `burst` patlama anıdır |
| K10 | Mavi ve kırmızı bölünmüş ekran, iki seçenek | `choices` ve `answer` ver. İki oyuncu için `performance:true` kullan |
| K11 | Projektör taraması | Saklanıp kaçmak için `performance:true` seç |
| K12 | Şişeyi inceleme veya bardaktan su içme | `pickup.item` ile `vial` ya da `cup` seç |
| K13 | Karakterin omuz hareketini izleyen küçük mor iç ses | Karakter 0, iç ses 1 |
| K14 | Zeminde çizilen sınır ve iki renkli zemin | `borderX` ile sınırı konumlandır. Haritayı ayrıca çizmek gerekmez |
| K15 | Özel isimden sözcüğe geçiş | `name` zorunlu. `word` verilmezse Türkçe küçük harfe dönüştürülür |
| K16 | Üç jeton aktarımı, isteğe bağlı elden ele atış | `arrivals` varış zamanlarını verir. İki ucu sahneye göre etiketle |
| K17 | Karanlıkta sıcak ışık, isteğe bağlı yardımla doğrulma | `state.color` 0'dan 1'e gider |
| K18 | Tokmak vuruşu veya belgeye mühür | `stamp:true` mührü seçer. `strike` temas anıdır |
| K19 | Aynı beş karakterle konuşma ve dinleme | `cast.actors` sırasını bölümler arasında koru |
| K20 | Klaket, iki kişilik karşılıklı konuşma | `take:1` kaçamak, `take:2` sert, `take:3` net. Her prova için ayrı plan oluştur |

## Tezgâhta para iadesi ve ekmek teslimi

K06'da `performance` iki oyunculu tezgâh hareketini seçer. İlk oyuncu müşteri, ikincisi satıcıdır. Kıyafetleri `performance.actors` dizisiyle değiştir. `flip:-1` yönü değiştirir ve oyuncu sırasını korur. `performance` verilmediğinde varsayılan mektup sahnesi çalışır.

```js
const iade=StickChannels.compile('K06',{
  performance:{exchange:'return'},duration:5,at:{push:2.3,collect:4}
});
const ekmek=StickChannels.compile('K06',{
  performance:{exchange:'redeem',flip:-1},duration:5,at:{receive:3,release:3.7}
});
```

- `return` ile müşteri parayı bırakır. Satıcı parayı geri iter, müşteri tekrar alır. Sırasıyla `place`, `letGo`, `touch`, `push`, `stop`, `release`, `collect` ve `reclaim` zamanlarını kullan. `performance:true` aynı hareketi seçer.
- `redeem` ile müşteri karneyi tezgâha koyar. Satıcı ekmeği uzatır. `receive` ile `release` arasında iki el de ekmeği tutar. Sıra `place`, `letGo`, `offer`, `receive`, `release`, `carry` şeklindedir.
- `plan.sample(t).performance` içindeki `pay` para veya karnedir. `loaf` yalnızca ekmek tesliminde doludur. Nesnenin `owner` değeri taşıyan kişiyi veya yüzeyi belirtir. İki el birlikte taşıyorsa değer `both` olur. `plan.draw(ctx,t).cast` içindeki her oyuncunun `props.contact` alanından hangi nesneye dokunduğunu okuyabilirsin.

## Bardak, şişe ve masa teması

```js
const su=StickChannels.compile('K12',{
  pickup:{item:'cup',steps:2,hold:.6},
  duration:7,at:{lift:2.1,sipStart:3.5,swallow:4.2,land:5.9}
});
```

K12'nin varsayılanı kapalı şişeyi incelemektir. Şişe kaldırıldığında ve masaya döndüğünde sıvının salınımı giderek azalır. Su içme hareketi için `cup` seç. Bardak `sipStart` ile `sipEnd` arasında dudağa dayanır. Yudum sırasında su seviyesi düşer. `plan.draw(ctx,t).motion.props.liquid.fraction` kalan doluluk oranıdır. Bu hareket iki boyutlu bir su bardağı için tasarlanmıştır.

K06 ve K12'de tek oyunculu `pickup` kullanırken `at` ile `notice`, `heel`, `contact`, `lift`, `inspect`, `lower`, `land` ve `release` zamanlarını bağlayabilirsin. `cup` için ayrıca `sipStart`, `swallow` ve `sipEnd` vardır. Her değer plan başından itibaren saniyedir. Motor adım sayısına göre oyuncuyla masayı aynı kadraja sığdırır. Özel yerleşim için `actor.x`, `actor.y` ve `actor.s` ver. Kendi dekorunu aynı hareketle eşlemek için `state.source` kullan.

## Olayı karakterlerle oynatma

K09, K11, K14, K16 ve K17'de karakter hareketlerini `performance:true` ile aç. Ayarı vermediğinde önceki efekt katmanı korunur. Örneğin, birinin elinden tutup ayağa kaldırıldığı planda temasın ilk anını ve rengin geri dönmeye başladığı anı anlatıma göre seçebilirsin.

```js
const plan=StickChannels.compile('K17',{
  performance:true,
  duration:4.8,
  at:{clasp:1.3,restore:2.7}
});
```

| Kanal | Karakter hareketi | Zaman işaretleri |
| --- | --- | --- |
| K09 | Ampule bakar, patlamadan sonra gözlerini kapatır, dizlerini kırıp kolunu kaldırır ve toparlanır. | `notice`, `burst`, `shield`, `recover` |
| K11 | Sandığın arkasına geçip çömelir. Işık geçene kadar saklanır, sonra doğrulup hızlanır. | `duck`, `hidden`, `clear`, `escape`, `land` |
| K14 | Çizginin iki yanında birer ayağıyla durur, aşağı bakar ve diğer tarafa geçer. `borderX` için 220–860 aralığını kullan. | `line`, `stop`, `check`, `cross`, `land` |
| K16 | İlk karakter üç jetonu tek tek atar. Diğeri her yakalamada avucunu indirerek ağırlığı karşılar. | `toss1`–`toss3`, `catch1`–`catch3` |
| K17 | İkinci karakter elini uzatır, ilk karakter kavrar. Birlikte doğrulup ellerini ayırırlar. | `offer`, `clasp`, `pull`, `restore`, `stand`, `release` |

- `performance:{flip:-1,actors:[{cols:['#267188','#27929b']},{}]}` yönü ve kıyafetleri değiştirir. Oyuncuların dizideki sırası aynalamada değişmez. Konum, ölçek ve temaslar hareket tarafından belirlenir. Yönetmen çizicisi yüklüyse aynı nesneye `drawActor:drawDirectedStick` ekleyebilirsin.
- `at` ile seçtiğin işaretleri planın içindeki saniyelere bağla. Olay sırasını koru. Aynı zaman dönüşümü oyuncuyu, nesneleri ve ışığı birlikte sürer. K16'da uçuş kaynak zamanında paraboliktir. Bir uçuşun ortasında hızı değiştirirsen ekrandaki hızı da değişir.
- `plan.sample(t).performance` pozları ve olay durumunu verir. K16'da `coins[i].center` ekran koordinatıdır. `owner` ilk elde 0, havada `null`, ikinci elde 1 olur. Tüm atış ve yakalama zamanları `plan.cues.departures` ve `plan.cues.arrivals` dizilerindedir. K17'de `linked` doğruyken iki bilek de `anchor` noktasındadır.
- `plan.draw(ctx,t)` sonucunda `cast` çizilen oyuncuları içerir. Kendi dekorunu üçüncü bağımsız değişkenle çizdiğinde zemin yüksekliğini `state.performance.actors[0].y` üzerinden al. Sandık ve projektör gibi eylemin parçalarını motor çizer.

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

## Seçenekleri okutma ve kararı gösterme

K07 ve K10'da `readFor` seçenekleri okumak için ayrılan ek saniyedir. Varsayılanı sıfırdır. `freezeAt` anında hareket durur ve kartlar görünür. `plan.cues.countdown` anında üç saniyelik sayaç başlar. Uzun seçenekler kelime sınırında iki satıra ayrılır. Çok uzun tek sözcüklerde yazı küçüleceği için kısa seçenekler kullan.

```js
const plan=StickChannels.compile('K07',{
  choices:['İlk yolu seç','Diğer yolu seç'],answer:1,
  freezeAt:1.6,readFor:1.2,
  swim:{x:235,y:1030,s:620,physics:{move:'stroke',speed:120,drift:20}},
  replay:{from:.6,speed:.5}
});
```

- Sayaç ve kartlar plan zamanını izler. `state.reading` sırasında `count` boş kalır. `state.paused` hem okuma hem sayaç boyunca doğrudur. `state.answer` sonuç açıklanana dek `null` kalır.
- K07'de el su yüzeyini geçtiğinde köpük ve halkalar oluşur. İzler akıntıyla taşınır ve 0,55 kaynak saniyesinde söner. Son temaslar `plan.draw(ctx,t).motion.props.wake` içindedir. Yalnız anlık teması çizmek için `swim.wake:false` kullan.
- İsteğe bağlı `replay` cevap açıklandığında gösterilen kesiti tekrar oynatır. `from` kaynak saniyesi, `speed` oynatma hızıdır. Başlangıç donma anından önce, hız sıfırdan büyük ve en fazla 1 olmalı. Varsayılan hız 0,5. `state.replaying` doğruyken dekoru ve ek çizimleri `state.source` ile sür. `plan.cues.replayEnd` anında hareket donduğu noktadan normal hızda devam eder. Süreyi elle seçersen tekrara yer bırak.
- K10'da `StickChannels.compile('K10',{choices:['Gerçek','Efsane'],answer:0,readFor:1,performance:true})` iki karakteri ayrı panellerde gösterir. Cevap açıklandığında yüz ve kol hareketleri değişir. Kıyafetler için `performance:{actors:[{cols:['#315d9e','#427dc5']},{}]}` kullan. Bu planda A solda, B sağda kalır. K10'da tekrar oynatma kullanacaksan karakter tepkisini ayrı bir planda göster.

## İsmi yazma ve kelimeye dönüştürme

```js
const archive=StickChannels.compile('K05',{
  name:'Kuzey Işık',lettering:true,duration:4,at:{reveal:.6,complete:3.5}
});
const word=StickChannels.compile('K15',{name:'İNCİ ÇİÇEĞİ',lettering:true});
```

K05'te arşiv görselini sahne işleviyle çiz. İsim soldan sağa belirirken kalem ucu alt çizgiyi takip eder. K15'te harfler sırayla değişir. Farklı uzunluktaki sonuç için `word` ver. Aksi halde Türkçe küçük harf dönüşümü kullanılır. Her iki planda da `at.reveal` başlangıcı, `at.complete` bitişi belirler. İlerleme oranı `plan.sample(t).lettering.u` içindedir. Önceki geçişi korumak için `lettering` ayarını kaldır.

## Rol, bakış ve ağız hareketi

```js
const plan=StickChannels.compile('K19',{follow:true,speech:{
  voices:{ANLATICI:null,YÖNETİCİ:0,KOMŞU:2},
  roles:[
    {voice:'ANLATICI'},
    {voice:'YÖNETİCİ',action:'ask',to:2,reaction:'shake'},
    {voice:'KOMŞU',text:'Ben görmedim.',action:'shrug',reaction:'doubt'}
  ],
  lines:[{s:0,e:1},{s:1,e:2,words:[{s:1.1,e:1.6,w:'Neden'}]},{s:2.2,e:3.6}]
}});
```

Yönetici soruyu komşuya sorar. Komşu başını iki yana sallar, ardından omuz silkerek cevap verir. Bu kez yönetici kuşkuyla bakar.

- `roles` ve `lines` aynı sırada ve eşit uzunlukta olmalı. Zamanlar saniye cinsindendir. Satırlar çakışmamalı. `speech.origin` kaynak zamanından çıkarılır. K20'de konuşma klaketten 0,6 saniye sonra başlar. Görünmeyen anlatıcıyı `null` ile eşleştir. Son satırda veya tüm planda yalnızca anlatıcı varsa da süre korunur.
- `to` oyuncunun numarasıdır ve sıfırdan başlar. Bakış, gövde dönüşü ve işaret eden el birlikte yönlenir. Hedef verilmezse konuşan önceki konuşmacıya yanıt verir. Arka arkaya kendi repliklerinde aynı kişiye bakar. İlk replikte sıradaki farklı konuşmacıya döner.
- Konuşanın `action` seçenekleri `ask`, `point`, `explain`, `shrug` ve `laugh`. Karşısındaki kişinin `reaction` seçenekleri `nod` (onay), `shake` (ret), `doubt`, `surprise`, `smile` ve `none`. Tepki belirtilmezse soruya kuşku, kahkahaya gülümseme, diğerlerine başıyla onay gelir.
- K19'da `follow:true` ile kamera konuşan ikiliye yaklaşır ve söz başka birine geçerken genişler. Varsayılan kadraj sabittir. Dekoru `plan.draw` içindeki sahne fonksiyonunda, sabit yazıları çağrıdan sonra çiz. Kamera merkezi ve yakınlaştırma oranı `plan.sample(t).camera` içinde `cx`, `cy`, `zoom` olarak gelir.

Ağız hareketinde öncelik zaman satırındaki `beats` değerindedir. Örneğin `beats:[[.3,.12,28],[.76,.15,36]],shapes:['ü','e']` iki vurguyu ve dudak biçimlerini belirler. Her üçlü sırayla satıra göre tepe saniyesini, yarı süreyi ve açıklığı verir. `shapes` isteğe bağlıdır. Verilirse her vurguyla bir küçük Türkçe ünlü eşleşmelidir. Ağzı kapalı tutmak için `beats:[]` ver.

Vurgu yoksa `words` içindeki sözcük aralıkları kullanılır. Bunlar satırlarla aynı kaynak saatindedir. Sözcükler de yoksa motor `roles[].text` içindeki ünlüler ve noktalama üzerinden ritmi tahmin eder. Metin de yoksa örnek ritim kullanır. Ses dosyası analiz edilmez.

Rol eşleştirmesi olmadan `turns:[{actor:0,start:0,duration:1.6,action:'ask',to:1,reaction:'nod'}]` kullanılabilir. Yüzleri ve kıyafetleri `cast.actors` ile özelleştir.

## Nesne çizimini değiştirme

Masa hareketlerini tek başına `StickDeskArt.draw(ctx,{x:380,y:1350,s:795,t:lt,physics:{action:'dial'}})` ile çağır. Yeni dekor ve nesne çizimleri için üçüncü argümana `drawSet(c,p,flip)` ve `drawObject(c,p,flip)` ver. Kanal planında aynı işlevler `art` altına girer. Nesne kavrama noktası `p.socket`, kalem ucu `p.tip`, çark merkezi `p.center`, ahizenin kulak noktası `p.ear`. Zemin y=0 ve ölçek 1000. Aynalama için `actor.flip:-1` kullan. Kamerayı oyuncuya ve nesneye birlikte uygula.

Test için repo kökünde `node skills/stick-figure/engine/tools/check-channels.cjs` çalıştır.

## Yürüyerek yaklaşma, nesneyle çalışma ve geri çekilme

K02, K03, K04, K08 ve K18 planlarında `approach` ile bütün hareketi tek planda kur. Örneğin üç kartı anlatımdaki üç vurguya denk getirmek için aşağıdaki planı kullan.

```js
const plan=StickChannels.compile('K02',{
  approach:{steps:2,pace:1,pause:.18,backstep:true,reaction:'doubt'},
  duration:8,
  at:{first:2.8,second:4.3,third:6.0}
});
```

- `steps` 0–6 adım, `pace` 0.65–1.4 hız çarpanı ve `pause` durduktan sonraki bekleme süresidir. `approach:{}` iki adımla başlar. Yalnızca kavrama ve bırakma gerekiyorsa `steps:0` seç. `approach` verilmezse eski yakın plan kullanılır.
- `backstep:true` ile karakter işi bitince bir adım geriye gider. `reaction` için `calm`, `doubt`, `surprise`, `fear`, `relief`, `focus`, `sad`, `joy` veya `angry` kullan.
- `actor.x` duruşun son adımda ulaşacağı noktadır. Varsayılan sabit kadraj hem yürüyüşü hem masayı kapsar. Diğer yönden yaklaşmak için `actor:{flip:-1}` ver. Masayı veya eldeki nesneyi ayrıca hareket ettirme.
- `plan.cues` içindeki `heel`, `ready`, `actionStart`, `actionEnd` ve `recover` son topuk temasını, duruşu, ana eylemin sınırlarını ve toparlanmayı verir. Kalem, mühür ve tokmak için `grasp`, `pickup`, `setDown` ve `release` de bulunur. Geri adımda ayaklar `rearLand` ve `frontLand` anlarında yere basar.
- `at` içine yalnızca değiştirmek istediğin olayların saniyelerini yaz. Hareket sırası korunmalı ve olaylar planın içinde kalmalı. Diğer olaylar aynı hız eğrisine uyar. `duration` tüm planı kapsar. K08'de geri sarma da bu süreye dahildir. Filmin ses işaretlerini `plan.cues` üzerinden al. `motion.props.f` hareketin kendi kare numarasıdır.
- `at` kullanmadan süreyi değiştirirsen yürüyüş, kavrama ve bırakma süreleri korunur. Kalan süre ana eyleme ayrılır. Bir vuruşu hızlandırmak istediğinde diğer bölümleri sıkıştırmamak için yakın olayları da `at` ile sabitle.

### Telefon konuşması

```js
const plan=StickChannels.compile('K04',{
  approach:{steps:2,reaction:'doubt'},
  duration:10,
  at:{listen:3.2,lower:7.4},
  callBeats:[[1,.6,.18,36],[0,1.3,.18,44],[1,2.2,.13,32],[0,3.2,.1,34]]
});
```

`callBeats` satırları [konuşmacı, vurgu saniyesi, yarı süre, ağız açıklığı] biçimindedir. 0 ekrandaki kişiyi, 1 karşı tarafı gösterir. Vurgu zamanı `listen` anına göredir ve aralık `lower` öncesinde bitmelidir. Ağız açıklığı 0–55 arasındadır. Karşı taraf konuşurken karakter başıyla tepki verir. Dinleme boyunca ahize kulakla birlikte hareket eder. Sessiz dinleme için boş dizi ver. Örnekteki sayılar deneme zamanlarıdır.

Kanal kodu olmayan projelerde aynı giriş ve çıkışı `StickDeskArt.draw` içindeki `physics.approach` ile kullanabilirsin. `StickDesk.plan(physics)` gerçek süreyi ve temasları verir. Yeni hareketlerin testini repo kökünde `node skills/stick-figure/engine/tools/check-approach.cjs` ile çalıştır.
