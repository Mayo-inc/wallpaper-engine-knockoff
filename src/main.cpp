// knockoff-wallpaper-engine: zeigt lebendige Hintergründe aus assets/ (AstrieOS Mod-API 5, siehe MODDING.md → Wallpaper).
// Gezeichnet wird im Wallpaper selbst (assets/<name>), die Mod startet es, wechselt und öffnet die Einstellungen.
//
// Neues Wallpaper: Ordner mit project.json nach assets/ legen und unten in WALLPAPER eintragen.
#include "astrie.hpp"

#include <array>
#include <string>
#include <string_view>

using astrie::Aufgabe;
using astrie::Wert;

struct Wallpaper {
    std::string_view id;            // für den Speicher und das Symbol auf dem Desktop
    std::string_view name, ordner, bild, farbe;
};
static constexpr std::array WALLPAPER = {
    Wallpaper{"puls", "Visualizer", "assets/puls-visualizer", "assets/symbol.svg", "#3b3478"},
    Wallpaper{"expressive", "Expressive", "assets/expressive", "assets/symbol-expressive.svg", "#2f2542"},
};
static constexpr std::string_view AKTIV = "wallpaper";      // Schlüssel im Mod-Speicher

static std::size_t aktuell = 0;

static std::size_t finden(std::string_view id) {
    for (std::size_t i = 0; i < WALLPAPER.size(); i++)
        if (WALLPAPER[i].id == id) return i;
    return 0;
}

static Aufgabe<> zeigen(std::size_t nummer) {
    const Wallpaper& w = WALLPAPER[nummer];
    co_await astrie::wallpaper::setzen(w.ordner);
    aktuell = nummer;
    co_await astrie::speicher::schreiben(AKTIV, std::string(w.id));
    astrie::log("Läuft:", std::string(w.name));
}

/// Läuft dieses Wallpaper schon, öffnet sich sein Zahnrad-Fenster. Sonst kommt es auf den Desktop.
static Aufgabe<> einstellenOderZeigen(std::size_t nummer) {
    std::string meldung;
    try {
        const Wert jetzt = co_await astrie::wallpaper::info();
        if (!jetzt["eigenes"].wahr() || nummer != aktuell) co_await zeigen(nummer);
        else if (jetzt["live"].wahr()) co_await astrie::wallpaper::einstellungen();
        else meldung = "Gerade ist nur das Standbild zu sehen (Qualität „Leistung“, Animationen „Ruhig“ oder zu schwer für dieses Gerät).";
    } catch (const astrie::Fehler& fehler) {
        meldung = fehler.what();
        astrie::warn(meldung);
    }
    if (!meldung.empty()) co_await astrie::toast(meldung, "warning");
}

ASTRIE_MOD {
    astrie::on("start", [](const Wert&) -> Aufgabe<> {
        try {
            const std::string zuletzt = (co_await astrie::speicher::lesen(AKTIV)).text();
            co_await zeigen(finden(zuletzt));
        } catch (const astrie::Fehler& fehler) {
            // z. B. „Hintergrund erlaubnis“ ist in den Einstellungen aus
            astrie::warn(fehler.what());
        }
        try {
            for (const Wallpaper& w : WALLPAPER)
                co_await astrie::desktop::verknuepfung(astrie::objekt({
                    {"id", std::string(w.id)}, {"name", std::string(w.name)}, {"bild", std::string(w.bild)},
                    {"beschreibung", std::string(w.name) + " zeigen und einstellen"}, {"farbe", std::string(w.farbe)},
                }));
            co_await astrie::tastenkuerzel("Alt+W"); // Einstellungen
            co_await astrie::tastenkuerzel("Alt+Q"); // nächstes Wallpaper der Mod
        } catch (const astrie::Fehler& fehler) {
            astrie::warn(fehler.what()); // geht auch ohne Symbole
        }
    });

    astrie::on("desktop.verknuepfung", [](const Wert& daten) -> Aufgabe<> { co_await einstellenOderZeigen(finden(daten["id"].text())); });
    astrie::on("tastenkuerzel", [](const Wert& daten) -> Aufgabe<> {
        const bool weiter = daten["kombi"].text() == "Alt+Q";
        co_await einstellenOderZeigen(weiter ? (aktuell + 1) % WALLPAPER.size() : aktuell);
    });
}
