# Eşya

60 parametreli Canvas eşyası, çizgi efektleri ve çevrimdışı galeri. Her eşyada tutma noktası var; büyük eşyalara isyan yüzü takılabiliyor. Senaryo taraması: `docs/gece/ihtiyac.md`.

Bu turda zayıf çizimler yenilendi: `slipper`, `scissors`, `key`, `cup` kulpu. 30 yeni eşya: `door`, `paper`, `table`, `window`, `pen`, `button`, `stamp`, `folder`, `safe`, `bag`, `elevator`, `car`, `pillow`, `gavel`, `sock`, `pot`, `bread`, `plate`, `knife`, `spoon`, `camera`, `flashlight`, `whistle`, `flag`, `ball`, `laptop`, `remote`, `drill`, `broom`, `briefcase`.

## API

```js
StickComicProps.draw(ctx, 'phone', {x: 540, y: 980, s: 1.4, face: 'rebel', crack: true});
StickComicProps.draw(ctx, 'door', {x: 540, y: 1400, s: 1.2, open: 0.6});
const [gx, gy] = StickComicProps.grip('suitcase', {x: 400, y: 1200, anchor: 'grip'});
StickComicFx.dust(ctx, {x: 500, y: 1400, t: 0.2});
StickComicFx.applyShake(ctx, {t, amp: 10});
```

Ortak parametreler: `x,y,s,rot,flip,anchor,color,accent,ink,shade,lw,open,fill,face,expression,look,blink,t,shadow,alpha`. Eşyaya özel: `cable, bills, hours, minutes, day, spin, folded, crack, steam, door, messy, contents, blade, pair, stamp, lid, on`.

Yeniden galeri: `flock /tmp/sfs-render.lock node scripts/gallery.mjs`

## Kareler

- `docs/galeri/index.html`
- `docs/galeri/kontakt-props.png`
- `docs/galeri/kontakt-face.png`
- `docs/galeri/kontakt-fx.png`

İki görsel tur: ilk turda makas halkası, yastık, büyüteç sapı, masa bacakları, düğme paneli, tabak/kaşık/ekmek; ikinci turda terlik çifti, anahtar dişi, kaşık kâsesi, fener ışını, kalem ucu, masa tablası, mühür, ekmek somunu, bıçak ve düdük.

## Eksikler

- Katalog kayıtları `docs/katalog/esya.json` içinde (60 eşya + 12 efekt); `catalog.json` dokunulmadı.
- Galeri karakter/hareket kartları başka alanın `L` kemiği yüzünden atlanabiliyor; eşya kontakt sayfası bundan etkilenmiyor.
- `npm test` `check-scene.cjs` içinde `jump at task.start` ile duruyor; sahne sürekliliği eşya çizimine bağlı değil.
- Sonraki eşya turu `docs/gece/ihtiyac.md` içindeki hâlâ eksik listesinde.
