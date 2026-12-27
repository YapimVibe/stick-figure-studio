# Mekân 2

Sekiz yeni 3D komedi mekânı `hybrid/src/library/locations/` altına eklendi. Hepsi mevcut `location()` sözleşmesini kullanır: `{id, build(THREE) => {group, lights, floorY:0, stage:{width:4.1, depth:2.2}}}`. Zemin `y=0`, karakter düzlemi `z=0.075`. Marka ve logo yok. `index.ts`, `kit.mjs`, mevcut mekânlar ve hibrit render dosyalarına dokunulmadı.

| Kimlik | Dosya | Siluet |
|---|---|---|
| `location.swimming-pool` | `swimming-pool.mjs` | Fayans salon, çıkış blokları, su bandı, kulvar ipleri, şezlong, cankurtaran kulesi |
| `location.mars-surface` | `mars-surface.mjs` | Kızıl zemin, iki uydulu gök, sırtlar, iniş aracı, sonda |
| `location.courtroom` | `courtroom.mjs` | Ahşap kürsü, tokmak, tanık yeri, terazi |
| `location.elevator` | `elevator.mjs` | Çelik kapılar, altın dikiş, kat göstergesi, düğmeler |
| `location.submarine` | `submarine.mjs` | Perçinli gövde, lomboz, vanalar, borular, periskop |
| `location.bank` | `bank.mjs` | Gişe, cam, kasa kapısı, kuyruk bariyeri |
| `location.hospital` | `hospital.mjs` | Yatak, serum, perde, monitör; kızılhaç yok |
| `location.market` | `market.mjs` | Tente, raflar, kasa tezgâhı, sandıklar |

Paket dışa aktarımı: `hybrid/src/library/locations/index-extra.ts`. Katalog taslağı: `docs/katalog/mekan2.json`.

## API

```js
import {buildExtraLocation} from './hybrid/src/library/locations/index-extra.ts';
const built = buildExtraLocation('location.swimming-pool', THREE);
// built.floorY === 0, built.stage.width === 4.1
```

Kayıt sonrası mevcut yol: `buildLocation('location.courtroom', THREE)`.

Önizleme:

```sh
flock /tmp/sfs-render.lock node scripts/preview-mekan2.mjs tur4
```

## Kareler

Dört tur, her turda 8 mekân × 4 plan (wide / medium / close / two-shot), iki yer tutucu figür, hibrit 9:16 kamera.

- `docs/gece/mekan2/tur4-wide.png`
- `docs/gece/mekan2/tur4-medium.png`
- `docs/gece/mekan2/tur4-close.png`
- `docs/gece/mekan2/tur4-two-shot.png`
- `docs/gece/mekan2/tur4-all.png`

Tur 1: Mars gemisi kadraj dışına kaçıyordu, havuz suyu yakında kayboluyordu, lomboz ve kasa silindiri yanlış eksendeydi, asansör düğmeleri yan duvardaydı. Tur 2–3: siluetler merkeze alındı, arka su bandı ve yüksek kürsü eklendi. Tur 4: şezlong öne alındı, denizaltı borusu lombozun üstüne çıktı, asansör kapılarına tekme plakası eklendi.

## `index.ts` kayıt farkı

`hybrid/src/library/locations/index.ts` şu anki içeriğe göre:

```diff
--- a/hybrid/src/library/locations/index.ts
+++ b/hybrid/src/library/locations/index.ts
@@ -1,2 +1,11 @@
 import livingRoom from './living-room.mjs'; import kitchen from './kitchen.mjs'; import bedroom from './bedroom.mjs'; import stairwell from './apartment-stairwell.mjs'; import street from './street.mjs'; import park from './park.mjs'; import classroom from './classroom.mjs'; import office from './office.mjs'; import cave from './cave.mjs'; import rome from './ancient-rome.mjs';
-export const locations=[livingRoom,kitchen,bedroom,stairwell,street,park,classroom,office,cave,rome]; export const locationById=new Map(locations.map(x=>[x.id,x])); export function buildLocation(id,THREE){const x=locationById.get(id);if(!x)throw new Error('Unknown location: '+id);return x.build(THREE)}; export default locations;
+import swimmingPool from './swimming-pool.mjs';
+import marsSurface from './mars-surface.mjs';
+import courtroom from './courtroom.mjs';
+import elevator from './elevator.mjs';
+import submarine from './submarine.mjs';
+import bank from './bank.mjs';
+import hospital from './hospital.mjs';
+import market from './market.mjs';
+export const locations=[livingRoom,kitchen,bedroom,stairwell,street,park,classroom,office,cave,rome,swimmingPool,marsSurface,courtroom,elevator,submarine,bank,hospital,market]; export const locationById=new Map(locations.map(x=>[x.id,x])); export function buildLocation(id,THREE){const x=locationById.get(id);if(!x)throw new Error('Unknown location: '+id);return x.build(THREE)}; export default locations;
```

Hibrit çalışma zamanı `hybrid/src/generated/locations.mjs` dosyasını `scripts/build-hybrid-runtime.mjs` ile klasördeki `.mjs` dosyalarından üretir. Koordinatör kayıttan sonra bu üretimi yenilemeli. `test-hybrid.mjs` hâlâ on mekân listesini kontrol eder.

## Eksikler

- `index.ts` ve üretilmiş kayıt henüz bağlanmadı; bu ajan yalnız yeni dosyalara yazdı.
- Kalite `prototype`; kullanıcı onayı yok.
- Kapı, su, kasa tekeri için `update(t)` yok; setler durağan.
- Yakın planda hastane serumu ve market bitkisi kadraj kenarında kalabilir; yatak, perde, raf ve tezgâh okunur.
