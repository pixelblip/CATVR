# Lap Cat

A seated A-Frame WebXR scene: a real cat model sits on your lap, looks up at you, and you can pet her with tracked hands.

## Run it

WebXR and local models need a local server, not a `file://` page.

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` on a Quest browser, or on your computer to preview.

## In the headset

1. Sit down before you enter VR.
2. Put the controllers down so Quest hand tracking turns on.
3. Look into your lap. The cat stays there and turns her head toward your face.
4. Stroke her with your fingers. She leans in and purrs.

On a desktop, click the cat and drag to pet.

## Model

The cat is kenchoo’s CC BY 4.0 [Bicolor Cat](https://sketchfab.com/3d-models/bicolor-cat-e623a618ca344a8393d7ba4d63ec23cf), a sculpted, textured, idle-animated model — not A-Frame primitives. Full credit is in `assets/CREDITS.md`.
