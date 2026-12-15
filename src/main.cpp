// knockoff-wallpaper-engine: zeigt lebendige Hintergründe aus assets/ (AstrieOS Mod-API 5, siehe MODDING.md → Wallpaper).
// Gezeichnet wird im Wallpaper selbst (assets/puls-visualizer), die Mod startet es und öffnet die Einstellungen.
#include "astrie.hpp"

#include <string>

using astrie::Aufgabe;
using astrie::Wert;

static constexpr auto VISUALIZER = "assets/puls-visualizer";

static Aufgabe<> zeigen() {
    const Wert w = co_await astrie::wallpaper::setzen(VISUALIZER);
    astrie::log("Läuft:", w["name"].text());
}

/// Läuft unser Wallpaper gerade, öffnet sich das Zahnrad-Fenster. Sonst kommt es zurück auf den Desktop.
static Aufgabe<> einstellenOderZeigen() {
    try {
        const Wert jetzt = co_await astrie::wallpaper::info();
        if (jetzt["eigenes"].wahr() && jetzt["live"].wahr()) co_await astrie::wallpaper::einstellungen();
        else if (jetzt["eigenes"].wahr()) co_await astrie::toast("Gerade ist nur das Standbild zu sehen (Qualität „Leistung“ oder Animationen „Ruhig“).", "info");
        else co_await zeigen();
    } catch (const astrie::Fehler& fehler) {
        astrie::warn(fehler.what());
        astrie::toast(fehler.what(), "warning");
    }
}

ASTRIE_MOD {
    astrie::on("start", [](const Wert&) -> Aufgabe<> {
        try {
            co_await zeigen();
        } catch (const astrie::Fehler& fehler) {
            // z. B. „Hintergrund erlaubnis“ ist in den Einstellungen aus
            astrie::warn(fehler.what());
            co_return;
        }
        try {
            co_await astrie::desktop::verknuepfung(astrie::objekt({
                {"id", "einstellen"}, {"name", "Visualizer"}, {"bild", "assets/symbol.svg"},
                {"beschreibung", "Puls-Visualizer einstellen"}, {"farbe", "#3b3478"},
            }));
            co_await astrie::tastenkuerzel("Alt+W");
        } catch (const astrie::Fehler& fehler) {
            astrie::warn(fehler.what()); // geht auch ohne Symbol
        }
    });

    astrie::on("desktop.verknuepfung", [](const Wert&) -> Aufgabe<> { co_await einstellenOderZeigen(); });
    astrie::on("tastenkuerzel", [](const Wert&) -> Aufgabe<> { co_await einstellenOderZeigen(); });
}
