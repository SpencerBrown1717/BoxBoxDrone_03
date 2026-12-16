# Sky Canvas CLI Preview

Offline light-show artwork. This is a standalone preview, not the Sky Canvas
desktop build or a flight controller. It has no hardware connection, network
access, terrain or flight calculations, and cannot create flight files.

Install Node.js 22.12 or later, download the versioned package from
https://www.boxboxdrone.com/sky-canvas and run these commands in a new folder
where the downloaded package is available:

```sh
npm install --offline --ignore-scripts ./skycanvas-preview-0.1.0.tgz
npm exec --offline -- skycanvas --version
npm exec --offline -- skycanvas example show.json
npm exec --offline -- skycanvas inspect show.json
npm exec --offline -- skycanvas render show.json preview.svg
```

Open preview.svg in your browser. Edit show.json to change the frame art and
run render to a new filename. The command intentionally does not overwrite
existing files. Dots are dark pixels; a palette letter is an illuminated
pixel. Set frameMs to 1000 through 10000. A show can have 1 to 24 frames, all with
the same dimensions up to 48 columns × 32 rows. This makes no claim that
physical aircraft could fly the artwork.
