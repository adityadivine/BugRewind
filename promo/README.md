# BugRewind • Tuesday

A 30-second silent-comedy investigation with a musical score. Contains a single four-frame red flash and cartoon blood. See [the shot plan](STORYBOARD.md).

## Rebuild

Run from promo with Node 22, Python 3.13, Chrome and npm. The lockfile and Python requirements cover the film. The first install needs network access. Once installed, rendering uses local artwork, audio and captured demo data.

```powershell
npm ci
python -m pip install -r requirements.txt
New-Item -ItemType Directory -Force out
npm test
python sound.py
npx remotion render src/index.tsx Cels out/final.mp4 --overwrite --image-format=png --crf=10 --concurrency=5 --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
python deliver.py
npx remotion still src/index.tsx Cover out/Cover.png --overwrite --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

Adjust the Chrome path on other systems. Run npm run studio after mixing to preview Tuesday with sound. Cels renders 450 exposures. FFmpeg holds each for two frames, mixes 48 kHz stereo and writes BugRewind.mp4, Teaser.mp4, Silent.mp4 and Hammer.mp4 under out. The script decodes all outputs, checking frame count, dimensions, audio presence, blank frames and flash length. Cover.png is the thumbnail.

Edit the poses in src/cast.tsx, ink and props in src/ink.tsx, and shot boundaries in src/index.tsx. Recut audio in sound.py alongside the frame ranges in deliver.py. Silent.srt supplies accessibility captions.

The optional capture.mjs uses the parent repository's Vite installation and Chrome. With the web workspace installed, run node capture.mjs from promo to refresh the six local views. It opens only the synthetic demo on loopback. The short uses the matrix and selected evidence pair. No investigation runs during capture.

## Credits

Aditya Raj created BugRewind. Original vector drawings and scripts are included under the repository MIT license. UI captures come from BugRewind at fa5c9a8. The three original WAV takes in audio were generated with OpenAI Sound for this production. No external recordings or character assets were used. Kalam and Patrick Hand are distributed via Fontsource under the SIL Open Font License. Remotion and other build dependencies keep their own licenses. Check Remotion's license for your organization before using its renderer.
