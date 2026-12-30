# BugRewind • Friday

A 44-second silent-comedy investigation with a musical score. Contains a single four-frame red flash and cartoon blood. See [the shot plan](STORYBOARD.md).

## Rebuild

GitHub renders the standalone video attachment URL in the repository README as an inline player. For a new cut, upload the new MP4 through GitHub's Markdown editor, replace the standalone URL, and update the downloadable copy in `docs/media/bugrewind.mp4`. Check the player in Preview.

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

Adjust the Chrome path on other systems. Run npm run studio after mixing to preview Friday with sound. Cels renders 1,320 frames. The characters hold each drawing for two frames. The splash uses all 30 frames per second. FFmpeg combines the picture with 48 kHz stereo and writes BugRewind.mp4, Teaser.mp4, Silent.mp4 and Hammer.mp4 under out. The script decodes all outputs, checking frame count, dimensions, audio presence, blank frames and flash length. Cover.png is the thumbnail.

Edit the poses in src/cast.tsx, ink and props in src/ink.tsx, and shot boundaries in src/index.tsx. Edit the shared 15-second teaser ranges in cuts.py. The full score and effects are mixed in sound.py. Silent.srt supplies accessibility captions.

Run `node capture.mjs` to refresh the captures. This optional step uses Chrome and the [deployed site](https://adityadivine.github.io/BugRewind/). It opens the public synthetic demo, selects the v1.1 cell and verifies evidence ev-a2 and its assertion text. It also captures the timeline, detection debt, reports and AI assistant. The token query must abstain on June 19 and retrieve one citation on June 20. Add `--model` to load the optional SmolLM2 model in the browser and refresh the summary control. This downloads about 100 MB. Ordinary capture and rendering use the saved model screen. No experiment runs. The pointer and underline in src/demo.tsx follow the recorded targets. Review the crops whenever the layout changes.

The showdown, ghost and flying paper are in src/stunts.tsx. The cart and spring are in src/loop.tsx. In sound.py each effect has a start time, take length, cut points, gain, playback rate and optional stereo pan. Numbered WAV filenames identify their original durations in seconds. The stamp.wav and panic.wav takes provide the stamp, gulp, spit and unplug sounds. Edit the animated bug in src/pest.tsx.

## Credits

Aditya Raj created BugRewind. Original vector drawings and scripts are included under the repository MIT license. UI captures come from the live BugRewind demo. The ten original WAV takes in audio were generated with OpenAI Sound for this production. No external recordings or character assets were used. Kalam and Patrick Hand are distributed via Fontsource under the SIL Open Font License. Remotion and other build dependencies keep their own licenses. Check Remotion's license for your organization before using its renderer.

The mix keeps effects on the animation timeline. A one-bar extension before the demo keeps the opening aligned. A seven-bar extension at 25.38 seconds uses a 380 ms crossfade to make room for the investigation. The mix checks that the original music resumes at the paper gag.

The sunglasses use the same local coordinates as the eyes. The export check measures their vertical motion relative to the left antenna over frames 472–491 of both full cuts.

Edit the hand-drawn title paths, commit graph and stamp in src/lettering.tsx. The lettering runs at 30 fps independently of the bug and hand in src/ending.tsx. The green and purple branches appear as the stamp lifts. The export checks measure their growth, the seal width and the GitHub address reveal.

The wooden stamp lands on frame 1,248 (41.6 seconds). The mix lines up the first transient in stamp.wav with the press and briefly lowers the score. The stamp lifts to reveal an oval crimson seal.
