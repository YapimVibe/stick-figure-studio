# Gece Nöbeti

[Çevrimdışı oynatıcı](izle.html) dokuz sessiz provayı tek dosyada açar. Seçtiğin sahnede takip kamerası ve sabit kamera arasında geçiş yapabilirsin. Boşluk tuşu oynatmayı durdurur veya başlatır. Ok tuşları birer kare ilerler. Kontroller odaktayken düğmeleri kullan.

[Dikey video](https://github.com/YapimVibe/stick-figure-studio/releases/download/v1.0.0/gece-sahne.mp4) ve [sabit kamera](https://github.com/YapimVibe/stick-figure-studio/releases/download/v1.0.0/gece-sabit.mp4) 30 fps hızında aynı 921 kareyi kullanır. İlk iki sahne kan göstermeden bıçaklanma ve ölümü canlandırır.

| Başlangıç | Hareket | Motor adı | Ayar |
| --- | --- | --- | --- |
| 0,00 sn | Bıçaklanma ve düşüş | `stab` | Tepki şiddeti |
| 4,03 sn | Ölüm | `death` | Tepkinin başlama süresi |
| 7,30 sn | Kılıç ve sopa | `duel` | Aksesuar uzunluğu |
| 10,67 sn | Yakın dövüş | `clash` | Vuruş gücü |
| 13,67 sn | Duvara çarpma | `wall` | Geri sekme |
| 16,53 sn | Merdivenden yuvarlanma | `tumble` | Basamak yüksekliği |
| 19,90 sn | Feneri kavrama | `lantern` | Ağırlık |
| 23,37 sn | Su, yağmur, ateş ve duman | `storm` | Rüzgâr yönü ve şiddeti |
| 26,60 sn | Karşılıklı konuşma | `exchange` | Yanıt aralığı |

## Prova dosyalarını yenileme

Bu klasörden `bash render.sh` iki videoyu ve bağımsız oynatıcıyı yeniler. Yalnız oynatıcı için `python3 paketle.py` yeterlidir. Kaynak sayfalar bu repodaki güncel motoru kullanır.

Hareket testlerini `bash ../kontrol.sh` ile çalıştır. Kurulumdan sonra oynatıcıyı ve kameraları karşılaştırmak için aşağıdaki komutu çalıştır.

```bash
node kontrol.cjs
```

Hareketler sahneye özel koreografiyle zamanlanır. Dekorun ve karakterlerin boyunu ayrı ayrı değiştirirsen temasları yeniden kontrol et. Sesi olan yapımlarda örnek konuşma zamanlarını gerçek hece zamanlarıyla değiştir.
