# Mekânlar

Sözleşmeli 10 mekân ve `index.ts` kaydı `hybrid/src/library/locations/` altında eklendi. Zemin, yüksek arka duvar/gök, geniş yanlar, ön/orta/arka katman ve karakterlerin orta şeridi korunur. Doku `paint.ts`, çizgi uyumu `ink.ts`, iki ton gölgeleme `shade.ts` üzerinden kullanılır.

Önizleme girişi `hybrid/src/library/locations/preview.mjs` içindedir. İki kod inceleme turunda sahne boyutu, derinlik ve malzeme katmanları düzeltildi. Kontakt sayfası kurulumu mevcut sahne ajanının bağlama kodunu bekliyor.

Kullanım: `buildLocation('location.kitchen', THREE)`.
