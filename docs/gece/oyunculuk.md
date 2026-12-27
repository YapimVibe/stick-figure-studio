# Oyunculuk katmanı (`web/alive.js`)

Sahnedeki karakterler boştayken de canlı durur: nefes, ağırlık aktarma, göz kırpma,
bakış kaçamakları ve konuşurken ağız, baş ve el hareketi.

- Varsayılan olarak açıktır, ek komut gerekmez.
- Deterministiktir: her kanal yalnızca sahne zamanına bağlıdır, kareye atlamak aynı sonucu verir.
- Basan ayaklar ve tutulan eşyalar yerinde kalır. Gag, etkileşim ve yürüme sırasında kısılır.
- Kişilik (tempo, genlik) karakter adı ve ruh halinden türetilir.
- Bir karakterde kapatmak için aktör stiline `alive: false` verilir.

Kontrol: `node skills/stick-figure/engine/tools/check-alive.cjs`
Kare şeritleri: `docs/gece/oyunculuk/` (`strips.cjs` ile üretilir, `off` kapalı hali gösterir).
