# Bölüm derleyicisi · yazar kılavuzu

Bu kılavuz beat sheet yazan ajan içindir. Motor dosyasına dokunma. Geçerli adları ezberleme; derleyici ad listesini motordan üretir. Yanlış adda hata, geçerli adları da yazar.

## Tek komut

```sh
npm run bolum -- hybrid/bolumler/ornek-kisa.beat.json
```

Sıra: doğrula → derle → lint → `flock /tmp/sfs-render.lock` ile hibrit render → çevrimdışı ses. Komut zaten bu kilidin altında başlatıldıysa ikinci kez beklemez. Çıktı `projects/bolum-<id>/`. Yalnız derlemek için `--compile-only`, sessiz bırakmak için `--no-sound`, kısa prova için `--720p`.

Şema: `npm run bolum:schema` → `hybrid/bolumler/beat-sheet.schema.json`.
Doğrulama: `node scripts/bolum-compile.mjs <beat.json> --validate`.

## Beat sheet iskeleti

```json
{
  "id": "ornek",
  "title": "Kısa başlık",
  "location": "location.bedroom",
  "lighting": "night",
  "cast": [
    {"x": -420, "style": {"character": "teyze", "mood": "supheli", "view": "front", "face": {"seed": 7}}},
    {"x": 480, "facing": -1, "style": {"character": "sarjAleti", "mood": "kizgin", "carry": "bavul"}}
  ],
  "props": [{"id": "kablo", "comicItem": "charger", "table": "start"}],
  "beats": [
    {"duration": 2.4, "caption": "Teyze bakıyor.", "camera": {"type": "two-shot", "transition": "whip"},
     "actions": [{"action": "walk", "actor": 0, "to": -380, "id": "git"}]},
    {"duration": 3.4, "caption": "Kablo fısıldıyor.", "punchline": true,
     "location": "location.living-room", "lighting": "evening",
     "actions": [{"action": "interaction", "motion": "whisper", "actor": 0, "to": 1}],
     "fx": "impactStar"}
  ],
  "sound": {"music": "bed-night", "mute": ["whooshCut"], "cues": [{"t": 1.2, "sfx": "ding"}]}
}
```

`cast` dizi veya `{ROL: {character, mood}}` nesnesi olabilir. `facing: -1` sağdaki oyuncuyu sola çevirir.

## Ne yazılır

- **Oyuncu:** insan preset, canlı eşya (`sarjAleti`, `telefon`…) veya yaratık (`kedi`, `kopek`…). Canlı eşya/yaratık yanında en az 850 birim bırak. `give` varsa teslim aralığı 640–730 olmalı; derleyici bu durumda kadroyu genişletmez.
- **Yüz:** `mood` boştaki ifade, eylemde `expression`. Kimlik: `face:{eyes, nose, head, marks, iris}` veya `face:{seed:42}`.
- **Görünüm:** `style.view` = `front|side|back`. Yürürken profil: `views:[{during:'git', view:'side'}]`. `during` eylem `id` ister.
- **Gag:** `{action:'gag', motion:'slipFall', actor:0}`. Yer değiştirenler: `panicRun`, `tiptoeSneak` (`to` ile).
- **Etkileşim:** `{action:'interaction', motion:'slipperThrow', actor:0, to:1}`. Solo kliplerde `to` yok. İki kişide partner zorunlu, eller boş olmalı (`carry` etkileşimi bozar).
- **Eldeki eşya:** sahne prop'u `comicItem` ile kütüphane kimliği alır (`charger`, `simit`, `medal`…). Oyuncu üstünde `carry` / `held`.
- **Mekân ve ışık:** kökte veya beat içinde `location` / `lighting`. Çoklu kesme: `locationCues`, `lightingCues`.
- **Kamera:** `wide|medium|close|two-shot|insert|reaction`. Geçiş: `whip|iris|smash|zoomPunch|glide`. Hareket: `crashZoom|slowPush`.
- **Efekt:** beat `fx` veya kök `fxCues`. Beat `fx` içindeki `x`, `y`, `scale`, `seed` korunur; `rain` ve `water` bütün sahneye uygulanır.
- **Odak:** `camera.prop`, `camera.focusProp` ve `camera.focus` plana aynen geçer. `insert` bir eşya ister.
- **Ses:** `sound.music`, `sound.mute`, `sound.cues`, `sound.remove`. Konuşma mırıltıdır; gerçek seslendirme yok.

## Süre

`duration` beat penceresidir. Derleyici eyleme aynı süreyi verir ki altyazı, kamera ve ses aynı saatte kalsın. Punchline ve gag yakın plan ister; yürüyüş wide, teslim insert.

## Kaçın

Aynı iki insanı her bölümde kullanma. Bilinmeyen adı uydurma. Tam bölüm üretmeden önce kısa beat ile `npm run bolum -- <dosya> --compile-only` çalıştır.
