# knockoff-wallpaper-engine

Lebendige Hintergründe für [AstrieOS](https://github.com/Mayo-inc/AstrieOS-re-ive), als Mod in C++. Braucht AstrieOS mit **Mod-API 5**.

## Ausprobieren

1. `knockoff-wallpaper-engine.zip` aus dem [neuesten Release](https://github.com/Mayo-inc/wallpaper-engine-knockoff/releases/latest) laden (oder selbst bauen, siehe unten).
2. In AstrieOS: **Einstellungen → Modding → Mod installieren**.
3. Im Mediaplayer ein Lied starten. Mit einer osu!-Beatmap ist der Takt genau, und bei Kiai blitzt es.

Auf dem Desktop liegt für jedes Wallpaper ein Symbol: Der erste Klick zeigt es, der nächste öffnet die Einstellungen.
**Alt+W** öffnet die Einstellungen, **Alt+Q** wechselt zum nächsten. Die Mod merkt sich, welches zuletzt lief.

## Dabei

**Puls-Visualizer** (`assets/puls-visualizer`), angelehnt an den Startbildschirm von osu!lazer: Dreiecke schweben im Logo, es pulsiert im Takt,
rundherum schlagen Balken aus. Bei Kiai blitzt es auf den Beats weiß, höchstens 3-mal pro Sekunde. Wer Blitze nicht verträgt, stellt
„Kiai-Blitz“ auf 0.

- **Hintergrund:** das Bild der laufenden Beatmap (oder das Cover), mit Abdunkeln und Unschärfe. Farben auf Wunsch aus dem Bild.
- **Dreiecke:** zehn Stile (gefüllt, Umriss, Verlauf, 3D-Facetten, Glas, Leuchten, Streifen …), schwebend oder als lückenloses Mosaik. Dazu Farbe,
  Bewegung, Drehung, runde Ecken und Hüpfen im Takt. Sie folgen der Logo-Farbe.
- **Hintergrund-Dreiecke** (eigener Tab): mit denselben Reglern wie im Logo oder eigenen. Der Hintergrund lässt sich mit der Logo-Farbe oder einer eigenen
  Farbe ausfüllen, einfarbig oder als Verlauf.
- **Ausblend-Effekte** (eigener Tab): Verlauf, Pixel, Retro-Raster, Punkte, Rauten, Dreiecke oder Linien, in acht Richtungen. Wirkt auf die Dreiecke,
  die Logo-Farbe und die Balken, die Kante folgt auf Wunsch der Musik. Dreiecke lassen sich auch verpixeln.
- **Logo-Farbe** (eigener Tab): passend zu den Farben, einfarbig oder als Verlauf (gerade, von der Mitte, im Kreis), mit fertigen oder eigenen Farben.
- **Material 3 Expressive** (eigener Tab, erst einschalten): Das Logo verwandelt sich im Takt in Cookies, Blumen, Herzen und mehr. Dazu Paletten
  wie Material You, hell oder dunkel, schwebende Formen, Balken als Pillen, Punkte oder welliger Ring und der Liedtitel als Karte.
- **Schriften:** neun mitgelieferte (`schrift/`, alle SIL Open Font License), jede auf dem Gerät installierte oder eine eigene Datei.
  Die eigene Datei braucht ein aktuelles AstrieOS (0.1.10 vom 16.12.2026) und bleibt in deinem Browser.
- **Logo:** das Astrie-A oder ein eigener Name mit bis zu vier Wörtern: Schrift, Anordnung (auch im Kreis), Farbe, Effekt und mehr.

**Expressive** (`assets/expressive`), im Stil von Material 3 Expressive: Formen wie Cookie, Blume, Sonne und Herz verwandeln sich mit Federung
ineinander, im Takt oder nach Zeit. Fünf Anordnungen, sieben Paletten aus der Material-You-Farbe (oder dem Bild zum Lied), hell und dunkel,
große Uhr und eine Musik-Karte mit welligem Fortschritt.

Alle Regler stehen in der `project.json` des Wallpapers.

Mit osu! oder ppy hat diese Mod nichts zu tun. Code und Logo sind eigene.

## Bauen

```sh
MOD_NAME=knockoff-wallpaper-engine bash bauen.sh
```

Braucht Emscripten, Podman oder Docker. Nur am Wallpaper gearbeitet? Auch dann neu bauen, es steckt mit im Paket.

| Ordner | Inhalt |
|---|---|
| `src/main.cpp` | die Mod: startet und wechselt Wallpaper, Symbole, Tastenkürzel. Neue Wallpaper in der Liste `WALLPAPER` eintragen |
| `assets/puls-visualizer/`, `assets/expressive/` | die Wallpaper (Canvas, JavaScript) und ihre Regler (`project.json`) |
| `assets/puls-visualizer/material.js` | Formen und Farbtöne für den Expressive-Stil |
| `assets/puls-visualizer/effekte.js` | Masken zum Ausblenden und Farbverläufe |
| `assets/puls-visualizer/schrift/` | mitgelieferte Schriften, SIL Open Font License (`OFL.txt`) |
| `assets/expressive/schrift/` | Google Sans, SIL Open Font License (`OFL.txt`) |
| `sdk/astrie.hpp` | Astrie-SDK für C++, Kopie aus AstrieOS |
| `hallo-cpp/` | Beispiel-Mod aus AstrieOS, gehört nicht zum Paket |

## Bilder

Das Banner und das Cover zeigen Werke von Künstlern auf Pixiv. Die Namen stehen auf den Seiten:

- https://www.pixiv.net/en/artworks/140435128
- https://www.pixiv.net/en/artworks/149016677

Die Bilder gehören ihren Künstlern. Die MIT-Lizenz dieser Mod gilt **nicht** für sie.
