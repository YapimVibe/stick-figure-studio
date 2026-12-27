# Sahne 3 · hibrit renderer entegrasyonu

## Eklenenler

- `locationCues` ve `lightingCues` artık kare zamanına göre son geçerli girdiyi seçiyor. Mekân grupları bölüm başında deterministik olarak kuruluyor, kare çizimi yalnız aktif grubu güncelliyor. Geriye dönük tekil `location` ve `lighting` alanları çalışmaya devam ediyor.
- StageLayer, `comicItem`, prop/type/kind alanlarını ve eski kablo/telefon kimliklerini `StickComicProps` ile çözüyor. Tanınmayan kimlikler mevcut legacy çizimine düşüyor.
- Temas masaları yalnız planın prop veya action satırlarında kullanılan tablo anahtarları için ekleniyor.
- Wide plan kadroyu sığdıracak kadar geri çekilir; karakterler yatayda sıkıştırılmaz. Karakterleri büyük tutmak sahnelemenin işidir (actor x konumları).
- Altyazı 720 genişlikte 60 px, 1080 genişlikte 84 px olarak alt güvenli marjda çiziliyor.

## API örneği

```json
{
  "location": "location.hybrid-workroom",
  "locationCues": [
    {"at": 5.3, "location": "location.swimming-pool"},
    {"at": 10.6, "location": "location.mars-surface"}
  ],
  "lighting": "night",
  "lightingCues": [
    {"at": 0, "preset": "night"},
    {"at": 5.3, "preset": "day"}
  ],
  "plan": {
    "props": [{"id": "old-cable", "item": "letter", "comicItem": "charger"}]
  }
}
```

## Görsel kontrol

- Round 1 [contact sheet](contact-sheet-round1.png)
- Round 2 [contact sheet](contact-sheet-round2.png)
- Hedefli kareler [frame 0](projects/sahne3-test/qa-final/frame-0.png), [frame 225](projects/sahne3-test/qa-final/frame-225.png), [frame 330](projects/sahne3-test/qa-final/frame-330.png)
- Test videosu [hybrid.mp4](projects/sahne3-test/hybrid-out/20261227T065154/hybrid.mp4)

Karelerde iş odası, havuz ve Mars kesmeleri, gece/gündüz/dramatic ışık geçişleri, büyük altyazı ve şarj aletinin comic çizimi kontrol edildi. Tanınmayan yeni eşya kimlikleri legacy envelope fallback kullanmaya devam eder.
