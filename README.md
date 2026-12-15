# knockoff-wallpaper-engine

Lebendige Hintergründe für [AstrieOS](https://github.com/Mayo-inc/AstrieOS-re-ive), als Mod in C++. Braucht AstrieOS mit **Mod-API 5**.

## Ausprobieren

1. `build/mod-paket/knockoff-wallpaper-engine.zip` nehmen (oder selbst bauen, siehe unten).
2. In AstrieOS: **Einstellungen → Modding → Mod installieren**.
3. Im Mediaplayer ein Lied starten. Mit einer osu!-Beatmap ist der Takt genau, und bei Kiai blitzt es.

Einstellen: Symbol **Visualizer** auf dem Desktop oder **Alt+W**.

## Dabei

**Puls-Visualizer** (`assets/puls-visualizer`), angelehnt an den Startbildschirm von osu!lazer: Dreiecke schweben im Logo, es pulsiert im Takt,
rundherum schlagen Balken aus. Bei Kiai blitzt es auf den Beats weiß, höchstens 3-mal pro Sekunde. Wer Blitze nicht verträgt, stellt
„Kiai-Blitz“ auf 0.

- **Hintergrund:** das Bild der laufenden Beatmap (oder das Cover), mit Abdunkeln und Unschärfe. Farben auf Wunsch aus dem Bild.
- **Dreiecke:** gefüllt, als Umriss oder gemischt. Oben blenden sie weich aus.
- **Logo:** das Astrie-A oder ein eigener Name mit bis zu vier Wörtern: Schrift, Anordnung (auch im Kreis), Farbe, Effekt und mehr.

Alle Regler stehen in `assets/puls-visualizer/project.json`.

Mit osu! oder ppy hat diese Mod nichts zu tun. Code und Logo sind eigene.

## Bauen

```sh
MOD_NAME=knockoff-wallpaper-engine bash bauen.sh
```

Braucht Emscripten, Podman oder Docker. Nur am Wallpaper gearbeitet? Auch dann neu bauen, es steckt mit im Paket.

| Ordner | Inhalt |
|---|---|
| `src/main.cpp` | die Mod: startet das Wallpaper, Symbol, Tastenkürzel |
| `assets/puls-visualizer/` | das Wallpaper (Canvas, JavaScript) und seine Regler (`project.json`) |
| `sdk/astrie.hpp` | Astrie-SDK für C++, Kopie aus AstrieOS |
| `hallo-cpp/` | Beispiel-Mod aus AstrieOS, gehört nicht zum Paket |
