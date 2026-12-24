# Melodisch dictee

Oefenapp voor het melodisch dictee van de notenleer. De app speelt setjes van
5 noten met echte pianoklank: de eerste noot wordt getoond, de 4 volgende
herken je op het gehoor. Installeerbare web-app (PWA) voor Android gsm en
tablet, volledig offline na de eerste keer laden.

## Nodig

- [Node.js](https://nodejs.org) 20 of recenter (met npm)

## Lokaal starten

```
npm install
npm run dev
```

Open daarna `http://localhost:5173` in de browser.

## Testen

```
npm test
```

De tests dekken de generator (5 noten per setje, elke stap een secunde of een
drieklanksprong, alles binnen het bereik, geen herhalingen), de controle van
antwoorden, de score per reeks en de lokale opslag.

## Bouwen

```
npm run build
npm run preview
```

`npm run build` zet de volledige app in de map `dist`. Die map bevat alles
(ook de pianosamples) en kan op eender welke statische webhosting geplaatst
worden. `npm run preview` toont het gebouwde resultaat op
`http://localhost:4173`, met werkende offline-cache.

## Op een Android-toestel installeren

Een PWA kan alleen geïnstalleerd worden vanaf een https-adres (of vanaf
`localhost`).

### Via een https-adres (aanbevolen)

1. Plaats de inhoud van `dist` op een statische hosting met https, bv.
   GitHub Pages. De app gebruikt relatieve paden en werkt dus ook in een
   submap zoals `https://<gebruiker>.github.io/<repo>/`.
2. Open het adres in Chrome op het toestel.
3. Kies in het menu (⋮) **App installeren** of **Toevoegen aan startscherm**.
4. Open de app één keer met internet. Daarna werkt ze zonder verbinding.

### Via een USB-kabel, zonder hosting

1. Zet op het toestel **USB-foutopsporing** aan (Ontwikkelaarsopties).
2. Start op de pc `npm run build` en `npm run preview`.
3. Verbind het toestel en voer uit: `adb reverse tcp:4173 tcp:4173`
   (adb zit in de Android platform-tools).
4. Open `http://localhost:4173` in Chrome op het toestel en installeer zoals
   hierboven.

## Opbouw

| Map | Inhoud |
|---|---|
| `src/muziek` | Muzieklogica zonder browser of interface: toonladders, generator, controle, reeks en score, leerpad, afspeelplan, statistiek |
| `src/audio` | Klank via de Web Audio API: instrumenten, samples laden, noten inplannen |
| `src/opslag` | Instellingen en historiek in localStorage |
| `src/ui` | Schermen, notenbalk (SVG) en opmaak |
| `public/samples` | Samples per instrument (één map elk) en `LICENTIE.txt` |

De muzieklogica staat los van de interface, zodat de app later met Capacitor
tot een APK verpakt kan worden.

### Een toonladder toevoegen

Voeg in `src/muziek/toonladders.ts` een nieuw blok toe aan `TOONLADDERS`: de
noten van het bereik (klank, naam, plaats op de notenbalk), de indexen van de
tonicadrieklank en de grondnoot. Ze verschijnt dan vanzelf in de instellingen.
Geef bij een toonladder met kruisen of mollen ook de `voortekening` op (soort
en plaats op de notenbalk); die wordt naast de sleutel getekend. Liggen de
noten buiten sol3 tot sol5, voeg dan ook samples toe in
`src/audio/instrumenten.ts`.

### Het leerpad aanpassen

De stappen van het leerpad staan in `LEERSTAPPEN` in `src/muziek/leerpad.ts`.
Er zijn vier soorten: `richting` (omhoog of omlaag), `stapsprong` (stap of
sprong), `trap` (één noot na de grondnoot, gekozen uit `pool`) en `melodie`
(`teRaden` noten, `niveau` 1 of 2). Een stap telt `VRAGEN_PER_STAP` vragen en
is geslaagd vanaf `SLAAGGRENS`; dan komt de volgende stap vrij. Geef een nieuwe
stap een eigen `id`: daaronder wordt de voortgang bewaard.

### Een instrument toevoegen

Zet de mp3-bestanden in een nieuwe map onder `public/samples` en voeg in
`src/audio/instrumenten.ts` een blok toe aan `INSTRUMENTEN`: naam, map, de
beschikbare samples (één om de paar halve tonen volstaat), bron en licentie.
Het instrument verschijnt dan vanzelf in de instellingen en in het Over-scherm.
Vul ook `public/samples/LICENTIE.txt` aan.

## Gegevens

Instellingen, resultaten en de voortgang van het leerpad blijven op het toestel (localStorage). Er is geen
account en geen server.

## Bronvermelding

Alle samples worden gebruikt onder
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). De volledige
bronvermelding staat in `public/samples/LICENTIE.txt` en in het Over-scherm.

| Klank | Bron |
|---|---|
| vleugel | Salamander Grand Piano (Yamaha C5) van Alexander Holm, via [Tonejs/audio](https://github.com/Tonejs/audio) |
| buffetpiano, viool, orgel | Versilian Studios Chamber Orchestra 2 Community Edition, via [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) |
| elektrische piano, gitaar | Fluid R3 GM-soundfont van Frank Wen, via [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) |
