/* Puls-Visualizer – Wallpaper für AstrieOS, angelehnt an den Startbildschirm von osu!lazer (eigener Code, eigenes Logo).
 *
 *   - Dreiecke schweben im Logo nach oben, bei lauter Musik schneller
 *   - Das Logo pulsiert auf jedem Beat (window.astrieWallpaper, genau mit osu!-Beatmap, sonst aus dem Bass)
 *   - Balken rund ums Logo folgen der Musik
 *   - Hintergrund: das Bild der laufenden osu!-Beatmap (oder das Cover), abgedunkelt und auf Wunsch unscharf
 *   - Auf dem Logo: das Astrie-A oder ein eigener Name mit bis zu vier Wörtern
 *   - Kiai: auf jedem Beat ein kurzer weißer Blitz im Logo und an den Seiten, höchstens 3 pro Sekunde
 *
 * Läuft auch in Wallpaper Engine, dann ohne Kiai und mit einem aus dem Bass erkannten Takt. */
(() => {
    'use strict';
    const leinwand = document.getElementById('bild');
    const g = leinwand.getContext('2d', { alpha: false });
    const TAU = Math.PI * 2;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));

    // ------------------------------------------------------------------ Einstellungen

    const e = {
        farben: 'material', farbe: '0.56 0.42 0.88', hintergrund: 'verlauf', groesse: 100, puls: 100, welle: true,
        bild: 'beides', bilddunkel: 55, bildblur: 0, bildzoom: true,
        inhalt: 'a', name: 'Astrie OS', namezeilen: 'auto', schrift: 'modern', schriftdicke: 800, namegroesse: 100, namedreh: 0, nameabstand: 0,
        namegross: false, namefarbe: 'weiss', namefarbe2: '1 0.85 0.4', nameeffekt: 'schatten', nametakt: true,
        dreieckart: 'solid', dreiecklinie: 100, dreieckende: 45, dreiecke: 50, dreieckgroesse: 100, tempo: 100, hintendreiecke: true, balkenart: 'dicht', balken: 100,
        blitz: 60, seiten: true, immer: false, titel: true, maus: 40
    };
    window.wallpaperPropertyListener = {
        applyUserProperties(p) {
            for (const [k, v] of Object.entries(p)) if (k in e) e[k] = v.value;
            bildHolen();
            schriftMass = null;
            farbenSetzen();
            dreieckeSetzen();
        }
    };

    // ------------------------------------------------------------------ Farben

    let material = '#8f6be0';
    const F = {};
    const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mischen = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
    const weRgb = w => String(w).trim().split(/\s+/).map(x => Math.round(klemm(Number(x) || 0, 0, 1) * 255));
    const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    function farbenSetzen() {
        let basis = [224, 84, 152];
        if (e.farben === 'material') basis = hexRgb(material);
        else if (e.farben === 'eigen') basis = weRgb(e.farbe);
        else if (e.farben === 'bild') basis = liedbild.farbe || hexRgb(material);
        // Sehr helle Farben abdunkeln, sonst geht das weiße Logo unter.
        const hell = (basis[0] * 0.3 + basis[1] * 0.59 + basis[2] * 0.11) / 255;
        F.logo = hell > 0.52 ? mischen(basis, [0, 0, 0], (hell - 0.52) * 1.5) : basis;
        F.logoTief = mischen(F.logo, [16, 6, 30], 0.35);
        F.hell = mischen(basis, [255, 255, 255], 0.45);
        F.stufen = [mischen(F.logo, F.logoTief, 0.45), F.logo, mischen(F.logo, F.hell, 0.35), mischen(F.logo, F.hell, 0.15)].map(c => css(c));
        F.grund = mischen(F.logo, [10, 7, 16], e.hintergrund === 'verlauf' ? 0.62 : 0.86);
        F.tief = mischen(F.logo, [8, 6, 13], 0.93);
        hintergrundBild = null;
    }

    // ------------------------------------------------------------------ Bild zum Lied

    const liedbild = { neu: null, alt: null, um: -1e9, farbe: null, angemeldet: false };

    /** Kräftigste Farbe eines Bildes – für „Farben: aus dem Bild“ */
    function farbeAus(bild) {
        const c = document.createElement('canvas');
        c.width = c.height = 24;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(bild, 0, 0, 24, 24);
        const p = x.getImageData(0, 0, 24, 24).data, eimer = new Map();
        for (let i = 0; i < p.length; i += 4) {
            const r = p[i], gr = p[i + 1], b = p[i + 2], max = Math.max(r, gr, b), min = Math.min(r, gr, b), satt = max ? (max - min) / max : 0;
            const k = (r >> 5) << 6 | (gr >> 5) << 3 | b >> 5, w = satt * satt * (max / 255) + 0.02, q = eimer.get(k) || [0, 0, 0, 0];
            q[0] += w; q[1] += r * w; q[2] += gr * w; q[3] += b * w;
            eimer.set(k, q);
        }
        const [w, r, gr, b] = [...eimer.values()].sort((a, z) => z[0] - a[0])[0];
        const f = [r / w, gr / w, b / w], max = Math.max(...f, 1);
        return f.map(v => Math.round(v * Math.max(1, 150 / max)));         // sehr dunkle Bilder etwas aufhellen
    }

    /** Erst anmelden, wenn es gebraucht wird: Solange das Wallpaper das Bild zeigt, legt AstrieOS es nicht selbst darüber. */
    function bildHolen() {
        if (liedbild.angemeldet || e.bild === 'aus' && e.farben !== 'bild') return;
        liedbild.angemeldet = true;
        window.astrieWallpaper?.on('bild', async b => {
            let bild = null;
            if (b.bild) try { bild = await createImageBitmap(b.bild); } catch { /* unlesbar */ }
            liedbild.alt = liedbild.neu;
            liedbild.neu = bild && { bild, art: b.art, fertig: null };
            liedbild.um = performance.now();
            liedbild.farbe = bild ? farbeAus(bild) : null;
            if (e.farben === 'bild') farbenSetzen();
        });
    }

    /** Abdunkeln und Unschärfe einmal vorrechnen, danach kostet das Bild fast nichts. */
    function bildFertig(q) {
        const merkmal = `${B}|${H}|${e.bilddunkel}|${e.bildblur}|${F.tief}`;
        if (q.merkmal === merkmal) return q.fertig;
        q.merkmal = merkmal;
        const c = q.fertig = document.createElement('canvas'), x = c.getContext('2d');
        c.width = Math.max(1, Math.round(B * 0.75));
        c.height = Math.max(1, Math.round(H * 0.75));
        const blur = e.bildblur / 100 * c.height * 0.045, rand = blur * 2;
        const f = Math.max((c.width + rand * 2) / q.bild.width, (c.height + rand * 2) / q.bild.height), b = q.bild.width * f, h = q.bild.height * f;
        if (blur > 0.4) x.filter = `blur(${blur}px)`;
        x.drawImage(q.bild, (c.width - b) / 2, (c.height - h) / 2, b, h);
        x.filter = 'none';
        x.fillStyle = css(F.tief, e.bilddunkel / 100);
        x.fillRect(0, 0, c.width, c.height);
        return c;
    }
    function bildZeichnen(jetzt, schlag) {
        if (e.bild === 'aus') return;
        const a = klemm((jetzt - liedbild.um) / 900, 0, 1);
        const passt = q => q && (e.bild === 'beides' || q.art === 'beatmap');
        const malen = (q, deckung) => {
            if (!passt(q) || deckung <= 0) return;
            const z = 1.03 + (e.bildzoom ? schlag * 0.012 * e.puls / 100 : 0), b = B * z, h = H * z;
            g.globalAlpha = deckung;
            g.drawImage(bildFertig(q), (B - b) / 2 - maus.x * e.maus / 100 * B * 0.02, (H - h) / 2 - maus.y * e.maus / 100 * H * 0.02, b, h);
            g.globalAlpha = 1;
        };
        if (a < 1) malen(liedbild.alt, passt(liedbild.neu) ? 1 : 1 - a);
        else if (liedbild.alt) { liedbild.alt.bild.close?.(); liedbild.alt = null; }
        malen(liedbild.neu, a);
    }

    // ------------------------------------------------------------------ Musik

    const BALKEN = 200;                      // wie viele rund ums Logo
    const roh = new Float32Array(64);
    const hoehe = new Float32Array(BALKEN);
    const musik = { laut: 0, bass: 0, spitze: 0.02, zuletzt: 0, versatz: 0, versatzUhr: 0 };

    window.wallpaperRegisterAudioListener?.(w => {
        let spitze = 0, bass = 0;
        for (let i = 0; i < 64; i++) {
            roh[i] = (w[i] + w[64 + i]) / 2 * (1 + i * 0.05);     // Höhen sind in Musik viel leiser
            if (roh[i] > spitze) spitze = roh[i];
            if (i < 10) bass += roh[i] / 10;
        }
        // An die Lautstärke des Lieds anpassen
        musik.spitze = Math.max(spitze, musik.spitze * 0.996, 0.004);
        let summe = 0;
        for (let i = 0; i < 64; i++) summe += roh[i] /= musik.spitze;
        musik.laut += (Math.min(1, summe / 64 * 3.2) * (spitze > 0.002 ? 1 : 0) - musik.laut) * 0.35;
        musik.bass = bass / musik.spitze;
        musik.zuletzt = performance.now();
        if (!window.astrieWallpaper) bassTakt(musik.bass);
    });

    // ------------------------------------------------------------------ Takt und Kiai

    const takt = { spielt: false, um: -1e9, laenge: 1000, erster: false, kiai: false, nr: 0 };
    let blitzUm = -1e9, blitzSeite = 0;
    const wellen = [];

    function beat(laenge, erster, seit = 0) {
        const jetzt = performance.now();
        takt.um = jetzt - seit;
        takt.laenge = klemm(laenge || 500, 200, 2000);
        takt.erster = erster;
        takt.nr++;
        if (e.welle && wellen.length < 5) wellen.push({ um: takt.um, stark: takt.spielt ? (erster ? 1 : 0.55) : 0.3 });
        // Höchstens 3 Blitze pro Sekunde, auch bei sehr schnellen Liedern (Schutz bei Lichtempfindlichkeit).
        if (takt.spielt && (takt.kiai || e.immer) && e.blitz > 0 && jetzt - blitzUm >= 334) {
            blitzUm = takt.um;
            blitzSeite = erster ? 2 : takt.nr & 1;          // 2 = beide Seiten
        }
    }
    window.astrieWallpaper?.on('takt', t => {
        takt.spielt = t.spielt;
        takt.kiai = t.spielt && (t.genau ? t.kiai : takt.kiai);
        if (t.spielt) beat(t.laenge, t.erster, t.seit);
    });
    window.astrieWallpaper?.on('kiai', k => { if (k.art !== 'fontaene') takt.kiai = k.an; });
    window.astrieWallpaper?.on('farben', f => { material = f.an ? f.akzent : '#8f6be0'; farbenSetzen(); });

    let bassSchnitt = 0;
    function bassTakt(bass) {                                // ohne AstrieOS (Wallpaper Engine)
        const jetzt = performance.now();
        takt.spielt = musik.laut > 0.03;
        if (bass > bassSchnitt * 1.25 + 0.04 && jetzt - takt.um > 280) beat(jetzt - takt.um, takt.nr % 4 === 3);
        bassSchnitt += (bass - bassSchnitt) * 0.1;
    }

    const lied = { titel: '', kuenstler: '', um: -1e9 };
    window.wallpaperRegisterMediaPropertiesListener?.(m => {
        if (m.title === lied.titel && m.artist === lied.kuenstler) return;
        Object.assign(lied, { titel: m.title, kuenstler: m.artist, um: performance.now() });
    });

    // ------------------------------------------------------------------ Dreiecke

    const neu = (unten, gross) => ({ x: Math.random(), y: unten ? 1 + Math.random() * 0.25 : Math.random() * 1.2, g: gross * (0.45 + Math.random() ** 2 * 1.1), t: Math.random() });
    let innen = [], hinten = [];
    function dreieckeSetzen() {
        const passend = (liste, n, gross) => {
            while (liste.length < n) liste.push(neu(false, gross));
            liste.length = n;
            return liste.sort((a, b) => b.g - a.g);          // große hinten
        };
        innen = passend(innen, Math.round(e.dreiecke * 0.6), 0.26);
        hinten = passend(hinten, e.hintendreiecke ? Math.round(6 + e.dreiecke * 0.28) : 0, 0.22);
    }
    function dreieckeZeichnen(liste, x, y, b, h, masse, farbe, dt, schub, linie = '') {
        const gr = e.dreieckgroesse / 100, ende = e.dreieckende / 100;
        g.lineJoin = 'round';
        for (const d of liste) {
            const s = d.g * masse * gr;
            d.y -= dt * schub * (0.35 + (d.g / 0.26) * 0.4) * masse / h * 0.16;      // große schweben schneller, das gibt Tiefe
            if (d.y * h + s < 0) Object.assign(d, neu(true, 1), { g: d.g });
            const mx = x + d.x * b, my = y + d.y * h;
            // Zum Ende hin ausblenden: oben weich verschwinden statt abgeschnitten werden, unten kurz einblenden.
            const mitte = (my + s * 0.6 - y) / h;
            const deckung = klemm(ende > 0 ? mitte / ende : 1, 0, 1) * klemm((1.12 - mitte) / 0.16, 0, 1);
            if (deckung <= 0.01) continue;
            g.globalAlpha = deckung * deckung * (3 - 2 * deckung);
            g.beginPath();
            g.moveTo(mx, my);
            g.lineTo(mx + s * 0.577, my + s);
            g.lineTo(mx - s * 0.577, my + s);
            g.closePath();
            const f = farbe[Math.floor(d.t * farbe.length)];
            if (e.dreieckart === 'umriss' || e.dreieckart === 'gemischt' && d.t * 7 % 1 < 0.5) {
                g.strokeStyle = linie || f;
                g.lineWidth = Math.max(1, masse * 0.007 * e.dreiecklinie / 100);
                g.stroke();
            } else {
                g.fillStyle = f;
                g.fill();
            }
        }
        g.globalAlpha = 1;
    }

    // ------------------------------------------------------------------ Zeichnen

    let B = 0, H = 0, hintergrundBild = null;
    const maus = { x: 0, y: 0, zx: 0, zy: 0 };
    addEventListener('mousemove', m => { maus.zx = m.clientX / innerWidth - 0.5; maus.zy = m.clientY / innerHeight - 0.5; });

    function groesse() {
        const f = Math.min(2, devicePixelRatio || 1), b = Math.round(innerWidth * f), h = Math.round(innerHeight * f);
        if (b === B && h === H) return;
        schriftMass = null;
        B = leinwand.width = Math.max(1, b);
        H = leinwand.height = Math.max(1, h);
        hintergrundBild = null;
    }
    /** Verlauf einmal vorzeichnen: jedes Bild neu wäre auf schwachen Rechnern das Teuerste. */
    function grund() {
        if (hintergrundBild) return hintergrundBild;
        const c = hintergrundBild = document.createElement('canvas');
        c.width = Math.max(1, B >> 1);
        c.height = Math.max(1, H >> 1);
        const x = c.getContext('2d');
        if (e.hintergrund === 'schwarz') { x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); return c; }
        const v = x.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) / 2);
        v.addColorStop(0, css(F.grund));
        v.addColorStop(1, css(F.tief));
        x.fillStyle = v;
        x.fillRect(0, 0, c.width, c.height);
        return c;
    }

    function balkenZeichnen(mx, my, r, dt, jetzt) {
        if (e.balkenart === 'aus') return;
        // Balken wandern langsam ums Logo, so schlägt der Bass nicht immer an derselben Stelle aus.
        musik.versatzUhr += dt;
        while (musik.versatzUhr > 0.05) { musik.versatzUhr -= 0.05; musik.versatz = (musik.versatz + 1) % BALKEN; }
        const still = jetzt - musik.zuletzt > 400 || !takt.spielt;
        const kiai = takt.kiai ? 1.25 : 1, abfall = Math.exp(-dt * 5.5);
        for (let i = 0; i < BALKEN; i++) {
            const q = (i + musik.versatz) % BALKEN;
            const ziel = still || q >= 64 * 1.6 ? 0 : roh[Math.floor(q / 1.6)] * kiai;
            hoehe[i] = Math.max(ziel, hoehe[i] * abfall);
        }
        const runden = e.balkenart === 'dicht' ? 5 : 2, lang = r * 1.05 * e.balken / 100, halb = r * TAU / BALKEN * 0.36;
        g.fillStyle = css(F.hell, e.balkenart === 'dicht' ? 0.22 : 0.6);
        // Viele einzelne Rechtecke: Die Grafikkarte fasst sie zusammen. Eine große Form aus 1000 Balken müsste die CPU rastern.
        for (let k = 0; k < runden; k++) for (let i = 0; i < BALKEN; i++) {
            const l = hoehe[i] * lang;
            if (l < 1.5) continue;
            const w = (i / BALKEN + k / runden) * TAU, c = Math.cos(w), s = Math.sin(w);
            g.setTransform(c, s, -s, c, mx, my);
            g.fillRect(r * 0.96, -halb, l, halb * 2);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
    }

    function astrieA(mx, my, r) {
        g.strokeStyle = '#fff';
        g.lineCap = g.lineJoin = 'round';
        g.lineWidth = r * 0.17;
        g.beginPath();
        g.moveTo(mx - r * 0.34, my + r * 0.46);
        g.lineTo(mx, my - r * 0.4);
        g.lineTo(mx + r * 0.34, my + r * 0.46);
        g.moveTo(mx - r * 0.19, my + r * 0.17);
        g.lineTo(mx + r * 0.19, my + r * 0.17);
        g.stroke();
        g.lineWidth = r * 0.035;
        g.beginPath();
        g.ellipse(mx - r * 0.02, my - r * 0.3, r * 0.5, r * 0.22, -0.44, 0, TAU);
        g.stroke();
    }

    // ------------------------------------------------------------------ Eigener Name

    const SCHRIFT = {
        modern: 'system-ui, "Segoe UI", Roboto, sans-serif', rund: '"Arial Rounded MT Bold", "Nunito", "Quicksand", "Varela Round", ui-rounded, system-ui, sans-serif',
        klassisch: 'Georgia, "Times New Roman", serif', technik: 'ui-monospace, "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace', locker: '"Comic Sans MS", "Comic Neue", cursive'
    };
    const schriftart = px => `${e.schriftdicke} ${px}px ${SCHRIFT[e.schrift] || SCHRIFT.modern}`;
    /** Höchstens vier Wörter, jedes höchstens 16 Zeichen */
    const woerter = () => {
        const w = String(e.name).trim().split(/\s+/).filter(Boolean).slice(0, 4).map(x => [...x].slice(0, 16).join(''));
        return e.namegross ? w.map(x => x.toLocaleUpperCase()) : w;
    };
    const abstand = px => { if ('letterSpacing' in g) g.letterSpacing = `${px * e.nameabstand / 100}px`; };

    /** Wörter so auf Zeilen verteilen, dass sie am größten in den Kreis passen. Maße gelten für Schriftgröße 100. */
    let schriftMass = null;
    function nameMessen() {
        const w = woerter();
        g.font = schriftart(100);
        abstand(100);
        const breite = t => g.measureText(t).width, luecke = breite(' ') || 28;
        const kandidaten = [];
        const teilen = (rest, zeilen) => { if (!rest.length) { kandidaten.push(zeilen); return; } for (let n = 1; n <= rest.length; n++) teilen(rest.slice(n), [...zeilen, rest.slice(0, n)]); };
        if (e.namezeilen === 'eine') kandidaten.push([w]);
        else if (e.namezeilen === 'wort') kandidaten.push(w.map(x => [x]));
        else teilen(w, []);
        let best = null;
        for (const zeilen of kandidaten) {
            const b = zeilen.map(z => z.reduce((s, x) => s + breite(x), 0) + luecke * (z.length - 1)), zh = 92, h = zeilen.length * zh;
            // Jede Ecke jeder Zeile muss im Kreis liegen (Radius 1 → Maß in Schrift-Einheiten)
            let r = 1;
            b.forEach((x, i) => { const oben = Math.abs(-h / 2 + i * zh), unten = Math.abs(-h / 2 + (i + 1) * zh); r = Math.max(r, Math.hypot(x / 2, Math.max(oben, unten) - 14)); });
            if (!best || r < best.r) best = { r, zeilen: zeilen.map((z, i) => ({ w: z.map(t => ({ t, b: breite(t) })), b: b[i] })), luecke, zh };
        }
        abstand(0);
        return schriftMass = best || { r: 1, zeilen: [], luecke: 0, zh: 92 };
    }

    function nameZeichnen(mx, my, r, schlag, blitz) {
        const farbe = e.namefarbe === 'hell' ? css(F.hell) : e.namefarbe === 'eigen' ? css(weRgb(e.namefarbe2)) : '#fff';
        g.save();
        g.translate(mx, my);
        g.rotate(e.namedreh * Math.PI / 180);
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        const stift = (t, x, y, px) => {
            if (e.nameeffekt === 'umriss') {
                g.lineWidth = px * 0.06;
                g.strokeStyle = farbe;
                g.strokeText(t, x, y);
                return;
            }
            if (e.nameeffekt === 'schatten') { g.fillStyle = css(F.logoTief, 0.75); g.fillText(t, x + px * 0.045, y + px * 0.06); }
            if (e.nameeffekt === 'leuchten') { g.lineWidth = px * (0.1 + schlag * 0.12); g.strokeStyle = css(F.hell, 0.35 + blitz * 0.5); g.strokeText(t, x, y); }
            g.fillStyle = farbe;
            g.fillText(t, x, y);
        };
        if (e.namezeilen === 'kreis') {
            // Einmal am Rand entlang, oben in der Mitte beginnend
            const text = woerter().join(' '), zeichen = [...text];
            let px = r * 0.3 * e.namegroesse / 100;
            g.font = schriftart(px);
            const weit = () => zeichen.map(z => g.measureText(z).width + px * e.nameabstand / 100);
            let b = weit(), radius = r * 0.7, summe = b.reduce((s, x) => s + x, 0);
            if (summe > radius * TAU * 0.92) { px *= radius * TAU * 0.92 / summe; g.font = schriftart(px); b = weit(); summe = b.reduce((s, x) => s + x, 0); }
            g.textAlign = 'center';
            let w = -summe / radius / 2;
            zeichen.forEach((z, i) => {
                w += b[i] / radius / 2;
                g.save();
                g.rotate(w);
                stift(z, 0, -radius * (1 + (e.nametakt ? schlag * 0.03 : 0)), px);
                g.restore();
                w += b[i] / radius / 2;
            });
        } else {
            const m = schriftMass || nameMessen(), px = r * 0.86 / m.r * 100 * Math.min(1.6, e.namegroesse / 100), k = px / 100;
            g.font = schriftart(px);
            abstand(px);
            g.textAlign = 'left';
            let nr = 0;
            m.zeilen.forEach((z, i) => {
                let x = -z.b * k / 2;
                const y = (i - (m.zeilen.length - 1) / 2) * m.zh * k;
                for (const wort of z.w) {
                    // Die Wörter hüpfen der Reihe nach, bei jedem Beat ein anderes
                    const dran = e.nametakt && takt.nr % Math.max(1, m.zeilen.reduce((s, q) => s + q.w.length, 0)) === nr++;
                    stift(wort.t, x, y - (dran ? schlag * px * 0.16 : 0), px);
                    x += (wort.b + m.luecke) * k;
                }
            });
            abstand(0);
        }
        g.restore();
    }

    function seitenBlitz(staerke) {
        const breite = B * 0.26;
        for (const seite of [0, 1]) {
            if (blitzSeite !== 2 && blitzSeite !== seite) continue;
            const x = seite ? B : 0, v = g.createLinearGradient(x, 0, seite ? B - breite : breite, 0);
            v.addColorStop(0, css(mischen(F.hell, [255, 255, 255], 0.5), staerke));
            v.addColorStop(1, css(F.hell, 0));
            g.fillStyle = v;
            g.fillRect(seite ? B - breite : 0, 0, breite, H);
        }
    }

    let zuletzt = 0;
    function bild(jetzt) {
        requestAnimationFrame(bild);
        const dt = klemm((jetzt - (zuletzt || jetzt)) / 1000, 0, 0.1);
        zuletzt = jetzt;
        jetzt = performance.now();
        groesse();
        // Ohne Musik atmet das Logo ruhig weiter.
        if (!takt.spielt && jetzt - takt.um > 2000) beat(2000, false);
        if (!takt.spielt) musik.laut *= Math.exp(-dt * 2);

        const weich = 1 - Math.exp(-dt * 5);
        maus.x += (maus.zx - maus.x) * weich;
        maus.y += (maus.zy - maus.y) * weich;
        const seit = (jetzt - takt.um) / 1000, klein = Math.min(B, H * 1.1);
        // Schnell hoch, weich zurück. Schnelle Lieder klingen schneller ab.
        const schlag = Math.min(1, seit / 0.03) * Math.exp(-seit * (takt.laenge < 400 ? 8 : 5.5)) * (takt.erster ? 1 : 0.65) * (takt.kiai ? 1.5 : 1) * (takt.spielt ? 1 : 0.35);
        const r = klein * 0.2 * e.groesse / 100 * (1 + (schlag * 0.07 + musik.laut * 0.05) * e.puls / 100);
        const mx = B / 2 - maus.x * e.maus / 100 * B * 0.03, my = H / 2 - maus.y * e.maus / 100 * H * 0.03;
        const schub = e.tempo / 100 * (1 + musik.laut * 4 + schlag * 3 + (takt.kiai ? 1.5 : 0));

        g.drawImage(grund(), 0, 0, B, H);
        bildZeichnen(jetzt, schlag);
        if (hinten.length) dreieckeZeichnen(hinten, -maus.x * e.maus / 100 * B * 0.015, 0, B, H, klein, [css(F.logo, 0.1), css(F.hell, 0.06), css(F.logo, 0.16)], dt, schub * 0.7, css(F.hell, 0.28));

        const blitzAlter = (jetzt - blitzUm) / 1000, blitz = blitzAlter < 0.6 ? Math.exp(-blitzAlter * 8) * e.blitz / 100 : 0;
        if (blitz > 0.01 && e.seiten) seitenBlitz(blitz * 0.55);

        balkenZeichnen(mx, my, r, dt, jetzt);

        for (let i = wellen.length - 1; i >= 0; i--) {
            const w = wellen[i], a = (jetzt - w.um) / 900;
            if (a >= 1) { wellen.splice(i, 1); continue; }
            g.strokeStyle = css(F.hell, (1 - a) ** 2 * 0.5 * w.stark);
            g.lineWidth = Math.max(1, r * 0.05 * (1 - a));
            g.beginPath();
            g.arc(mx, my, r * (1 + a * 0.55), 0, TAU);
            g.stroke();
        }

        // Logo: Scheibe, Dreiecke darin, Blitz, weißer Rand
        g.save();
        g.beginPath();
        g.arc(mx, my, r, 0, TAU);
        g.fillStyle = css(F.logoTief);
        g.fill();
        g.clip();
        dreieckeZeichnen(innen, mx - r, my - r, r * 2, r * 2, r * 2, F.stufen, dt, schub);
        if (blitz > 0.01) { g.fillStyle = `rgba(255,255,255,${Math.min(0.85, blitz)})`; g.fillRect(mx - r, my - r, r * 2, r * 2); }
        g.restore();
        g.strokeStyle = '#fff';
        g.lineWidth = r * 0.085;
        g.beginPath();
        g.arc(mx, my, r, 0, TAU);
        g.stroke();
        if (e.inhalt === 'a') astrieA(mx, my, r);
        else if (e.inhalt === 'name') nameZeichnen(mx, my, r, schlag, blitz);

        // Am Handy steht das Lied schon auf der Startseite, dort wäre der Titel hinter den Symbolen.
        if (e.titel && lied.titel && B > H * 0.8) {
            const a = klemm((jetzt - lied.um) / 600, 0, 1), gr = Math.max(13, klein * 0.026);
            g.textAlign = 'center';
            g.fillStyle = `rgba(255,255,255,${0.92 * a})`;
            g.font = `700 ${gr}px system-ui, sans-serif`;
            const y = Math.min(H - gr * 5.5, my + r * 2.05);
            g.fillText(lied.titel, B / 2, y, B * 0.8);
            g.fillStyle = `rgba(255,255,255,${0.62 * a})`;
            g.font = `400 ${gr * 0.78}px system-ui, sans-serif`;
            if (lied.kuenstler) g.fillText(lied.kuenstler, B / 2, y + gr * 1.25, B * 0.8);
        }
    }
    bildHolen();
    farbenSetzen();
    dreieckeSetzen();
    requestAnimationFrame(bild);
})();
