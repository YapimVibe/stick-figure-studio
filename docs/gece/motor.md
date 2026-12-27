# Hibrit motor kalite katmanı

## Eklenenler

- `scripts/lib/bolum/compiler.mjs` oyuncu x konumlarını okunaklı genişliğe otomatik taşır. İnsan oyuncular için en az 520, canlı eşya oyuncuları için 850 birim aralık korunur. Çözülemeyen genişlik `stagingWarnings` ile raporlanır.
- `hybrid/src/hybrid/StageLayer.ts` `fxCues` listesini `StickComicFx` ile çizer. İlk on altı gag'in tozu, hız çizgisi ve konfetisi otomatiktir; sonraki gag'ler ve etkileşimler kendi efektini taşır. `shake` kamerayı sarsar, `vignette` kenarları karartır. Tutulan eşya, onu tutan elden hemen önce çizilir; duvak, pelerin ve geniş gövde eşyayı örtmez.
- Mekân kurulurken oyuncuların altındaki zemin ölçülür ve set o kadar indirilir. Yeni mekân için `node scripts/check-sets.mjs` oyun alanını ve zemini denetler (`npm run hybrid:test` içinde de çalışır).
- `node scripts/hybrid-frames.mjs <proje>[@t1,t2] --every 1` gerçek hibrit render'dan kare ve kontak sayfası çıkarır; ayrıntı `uretim-testi.md` içinde.
- `hybrid/src/hybrid/camera.mjs` `whip`, `iris`, `smash`, `zoomPunch` geçişlerini ve `crashZoom`, `slowPush` kamera hareketlerini destekler.
- Caption satırları `words`, `speaker`, `captionStyle` ile kelime vurgusu ve konuşmacı rengi alır. Varsayılan alt güvenli bölge, yüzler aşağı yaklaştığında artırılır.
- `node scripts/lint-sahne.mjs <project>` envelope fallback prop'larını, kadraj dışı ve çakışan oyuncuları, üç saniyeden uzun statik aralıkları ve aynı görünüm imzalarını raporlar.

## API örneği

```json
{
  "fxCues": [{"at": 8.1, "type": "impactStar", "actor": 1, "duration": 0.5}],
  "shots": [
    {"at": 0, "type": "wide"},
    {"at": 4, "type": "close", "transition": "whip", "move": "crashZoom", "duration": 0.5},
    {"at": 6, "type": "two-shot", "transition": "iris", "move": "slowPush", "duration": 1.2}
  ],
  "captionStyle": {"highlightColor": "#ffd23a", "speakerColors": {"auntie": "#8fd8ff"}}
}
```

## Görsel kontrol

- [Round 1 contact sheet](projects/hybrid-demo/hybrid-out/20261227T072239/contact-sheet-round1.png)
- [Round 2 contact sheet](projects/hybrid-demo/hybrid-out/20261227T072239/contact-sheet-round2.png)
- [Hybrid render](projects/hybrid-demo/hybrid-out/20261227T072239/hybrid.mp4)

## Kalanlar

- `npm test`, paylaşılan çalışma kopyasında başka ajanın `views.js` değişikliği nedeniyle `check-approach.cjs` içinde beklenmeyen modül listesi farkıyla duruyor. `npm run hybrid:test` ve bölüm derleyici sınaması geçiyor.
- Iris geçişi CSS overlay olarak, diğer geçişler kamera çerçevesi üzerinden uygulanır. WebGL post-process geçişi eklenmedi.

## Bölüm kullanım raporu

Büyüyen kütüphanede bir bölümün hangi varlıkları kullandığını görmek için:

```sh
node scripts/bolum-report.mjs hybrid/bolumler/ornek-kisa.beat.json
```

Rapor süreyi, oyuncu kadrosunu, mekânları, ışığı, kamera planlarını, hareketleri, efektleri, eşyaları ve katalog kapsamasını JSON olarak verir. Yeni video eklenirken raporu arşivlemek, kütüphanenin hangi alanlarının tekrar kullanıldığını izlemeyi sağlar.

## Kütüphane kullanım raporu

```sh
node scripts/assets-report.mjs --summary
node scripts/assets-report.mjs > /tmp/assets-report.json
```

İkinci komut kullanılmayan, birden fazla bölümde kullanılan ve katalogda eşleşmeyen varlıkları listeler.
