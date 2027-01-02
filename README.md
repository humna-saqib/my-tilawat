# Quran

A Quran reading and recitation website. It is plain HTML, CSS and JavaScript, with no build step.

* Read all 114 surahs and 30 parahs with Urdu and English translation
* Tap any Arabic word to hear only that word
* A page that explains how every sign sounds, with words to hear
* Bookmark where you stopped and see your progress
* "Listen to me" checks your recitation word by word, on your own device

* Family login: each person has a private bookmark on every device. See [SETUP-LOGIN.md](SETUP-LOGIN.md)

It checks words only, not tajweed or short vowels. It can make mistakes.

It opens without internet after the first visit. Recitation audio streams from the internet, except Al Fatihah and Surahs 105 to 114.

## Change it

After changing any file, run `python3 make-offline.py`. Without this, visitors keep the old version.

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The microphone needs HTTPS or localhost.

## Credits

* Arabic text: Tanzil Project, Uthmani script (tanzil.net)
* Urdu translation: Syed Abul Ala Maududi
* English translation: Saheeh International
* Recitation: Mishary Rashid Alafasy, from everyayah.com. Single words from Quran.com
* Listening model: tarteel-ai/whisper-tiny-ar-quran, Apache 2.0. ONNX version by omartariq612, then trimmed to Arabic and compressed
* ONNX Runtime Web: MIT
* Firebase JavaScript SDK: Apache 2.0
* Fonts: Scheherazade New, Noto Naskh Arabic and Figtree, SIL Open Font License 1.1
* Icons: Lucide, ISC

The text, translations and audio belong to their owners. Check their terms before you reuse them.
