# Ses katmanı

Sessiz bölüm videolarına çevrimdışı, özgün, prosedürel komedi sesi. Ücretli servis, API anahtarı, telifli örnek veya yayın yok.

## Ne eklendi

- `scripts/lib/ses/` : DSP, WAV, 24 SFX, 3 döngülü müzik yatağı, cue türetme, ducking miks, loudnorm, video kopyalı mux.
- `scripts/ses.mjs` : cue sheet ve mix CLI.
- `scripts/ses-library.mjs` : SFX/müzik önizleme WAV’ları.
- `scripts/test-ses.mjs` : sentez, perde, loop dikişi, cue ve loudness sınaması.

SFX: `boing`, `pop`, `slideWhistleUp`, `slideWhistleDown`, `slip`, `thud`, `fall`, `recordScratch`, `ding`, `whooshCut`, `footstep`, `footsteps`, `tiptoe`, `tiptoeRun`, `sadTrombone`, `sparkle`, `door`, `snore`, `talkBlip`, `whistle`, `splash`, `crowd`, `gasp`, `gulp`.

Müzik: `bed-night`, `bed-day`, `bed-evening`. Aydınlatmaya göre seçilir. Konuşma blibi sırasında müzik duck edilir.

## API

```sh
node scripts/ses.mjs cues --project bolum-k16-01
node scripts/ses.mjs mix --project bolum-k16-01
node scripts/ses.mjs mix --project bolum-k08-02 --overrides projects/bolum-k08-02/ses-overrides.json
node scripts/ses-library.mjs projects/ses-library
node scripts/test-ses.mjs
```

Cue sheet, `scripts/bolum-compile.mjs` çıktısındaki `plan.actions`, `shots`, `captions`, `lightingCues` ve `locationCues` alanlarından türer. Gag tepe zamanları `gag-motions.js` kliplerine göredir. İsteğe bağlı `ses-overrides.json`:

```json
{
  "music": "bed-evening",
  "mute": ["whooshCut"],
  "cues": [{"t": 12.4, "sfx": "ding", "gain": 0.6}],
  "remove": [{"sfx": "snore"}]
}
```

Mux videoyu yeniden kodlamaz: `-c:v copy`. Hedef yaklaşık -14 LUFS, tepe < 0 dB.

## Demo çıktıları

K16-01, 46.0 s, `bed-night`, 317 cue (280 talk / 37 sfx)

- `projects/bolum-k16-01/hybrid-out/20261226T225235/hybrid-ses.mp4`
- `projects/bolum-k16-01/hybrid-out/20261226T225235/hybrid-ses.wav`
- `projects/bolum-k16-01/hybrid-out/20261226T225235/hybrid-ses-cues.json`
- `projects/bolum-k16-01/hybrid-out/20261226T225235/hybrid-ses-loudness.json`
- WAV: -14.0 LUFS, max_volume -1.5 dB, true peak -1.4 dB
- MP4 AAC: -14.1 LUFS, true peak -1.2 dB
- Video MD5 kopyası: `6baf48978dc0ee9b92330a4a7e702ab8`

K08-02, 49.8 s, `bed-day`, 341 cue (301 talk / 40 sfx)

- `projects/bolum-k08-02/hybrid-out/20261226T225620/hybrid-ses.mp4`
- `projects/bolum-k08-02/hybrid-out/20261226T225620/hybrid-ses.wav`
- `projects/bolum-k08-02/hybrid-out/20261226T225620/hybrid-ses-cues.json`
- `projects/bolum-k08-02/hybrid-out/20261226T225620/hybrid-ses-loudness.json`
- WAV: -14.1 LUFS, max_volume -1.4 dB, true peak -1.4 dB
- MP4 AAC: -14.2 LUFS, true peak -1.1 dB
- Video MD5 kopyası: `558a01b8bf0b8fe6a06247b314e74bfb`

QA görselleri: `projects/ses-qa/`

İki tur: ilk mikste müzik boşluklarda neredeyse yoktu; ikinci turda yatak yükseltildi, talk attack yumuşatıldı, caption-in pop’ları kaldırıldı.

## Eksikler

- Konuşma gerçek söz değil, karaktere göre perde değişen mırıltı blibi.
- Cue zamanı beat/shot başlangıcı ve gag tepe ofsetinden gelir; render edilmiş poz örneklemesi yok.
- Havuz/sıçrama SFX’i caption anahtar kelimesinden gelir; hibrit hâlâ tek workroom setinde.
- Her kamera kesmesinde whoosh var; bazı kesmeler için yoğun gelebilir.
- Müzik yatakları basit prosedürel pluck/pad; düzenlenmiş skor değil.
- AAC mux true peak’i WAV’dan ~0.3 dB yükseltebilir; yine 0 dB altında.
