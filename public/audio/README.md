# Audio assets

Run `npm run fetch-audio` to fetch the available classic SFX. Existing files are never overwritten. You can also place your own licensed MP3 or WAV files in this directory using these exact, case-sensitive names:

- `overworld.mp3` / `.wav` — overworld background theme
- `underground.mp3` / `.wav` — underground background theme
- `art-theme.mp3` / `.wav` — showcase and beyond-the-code background theme
- `jump.mp3` / `.wav` — jump sound effect
- `coin.mp3` / `.wav` — coin sound effect
- `pipe.mp3` / `.wav` — pipe transition sound effect
- `flagpole.mp3` / `.wav` — finale sound effect
- `secret.mp3` / `.wav` — chess Easter egg sound effect

Audio is enabled after the player's `PRESS START` interaction. Each file is tried as MP3 first, then WAV. Any missing or failed asset automatically falls back to the built-in Web Audio chiptune soundtrack or effect.
