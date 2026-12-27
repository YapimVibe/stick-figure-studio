# Hibrit mekân modülü

Bir mekânı `hybrid/src/library/locations/` altında ayrı bir `.mjs` dosyasında tanımla. Her modülün varsayılan dışa aktarımı bu sözleşmeyi kullanır.

```js
export default {
  id: 'location.ornek',
  build(THREE) {
    const group = new THREE.Group();
    // Dekor ve zemin mesh'lerini group'a ekle.
    return {
      group,
      lights: [], // İsteğe bağlı THREE.Light dizisi
      floorY: 0,
      stage: { width: 8, depth: 10 },
      update(t) {}, // İsteğe bağlı, t sahnenin saniyesi
    };
  },
};
```

Sahne ayarında `location: 'location.ornek'` ile seçilir. Kimlik benzersiz olmalı. `build` her çağrıda yeni bir grup üretir. Hareketli dekor için `update(t)` zamanın doğrudan örneklenmesiyle çalışmalı, önceki karelere bağlı olmamalı.

Koordinatlar [scene-config.mjs](../../hybrid/src/hybrid/scene-config.mjs) içindeki `worldPoint` ile aynı. Bir 2D sahne birimi 0.00216 Three.js birimidir. +X sağ, +Y yukarı, +Z ön taraftır. 2D y=0 tabanı `floorY` düzlemine yerleşir. `stage.width` ve `stage.depth` zeminin kullanılabilir ölçüleridir ve Three.js birimiyle verilir. Karakterler varsayılan olarak z=0.075 çizgisinde durur. Kamera bu çizginin +Z tarafındadır, arka dekor −Z yönündedir.
