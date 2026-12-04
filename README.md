# OpenDashboard

Et dashboard for veggskjerm som viser utnyttede sårbarheter, nye CVE-er, ransomware-ofre og varsler fra åpne kilder. Det er en POC: statisk Svelte-side på GitHub Pages, oppdatert hvert femte minutt av GitHub Actions.

Siden er laget for en skjerm uten interaksjon. Den roterer automatisk mellom fem sider (16 sekunder per side) og skalerer en 1920×1080-scene til skjermen.

**Live:** https://smedsrud.github.io/OpenDashboard/

## Kilder

| Kilde | Innhold | Oppdateres |
|---|---|---|
| [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) | Sårbarheter som er bekreftet utnyttet | Ukedager |
| [NVD](https://nvd.nist.gov/) | Nye CVE-er siste 7 dager, med CVSS | Fortløpende |
| [FIRST EPSS](https://www.first.org/epss/) | Sannsynlighet for utnyttelse neste 30 dager | Daglig |
| [Ransomware.live](https://www.ransomware.live/) | Ofre publisert på lekkasjesider | Fortløpende |
| NSM, CERT-EU, CISA | Nyheter, varsler og advisories (RSS) | Ved publisering |

Ingen av kildene krever API-nøkkel.

## Slik fungerer det

```
GitHub Actions (cron */5)
  └─ scripts/fetch-data.mjs   henter, validerer og renser → public/data.json
  └─ vite build               Svelte → dist/
  └─ deploy-pages             publiserer dist/ til GitHub Pages

Nettleser
  └─ leser ./data.json hvert minutt og animerer endringer
```

GitHub kjører planlagte jobber med noe forsinkelse, så reell frekvens er ofte 5–15 minutter. Planlagte jobber stopper etter 60 dager uten aktivitet i repoet.

## Kiosk

- `?slide=3` starter på en bestemt side, og `?pause` stopper rotasjonen. Begge er nyttige ved oppsett av skjermen.
- Touch: sveip til venstre/høyre for å bytte side, eller trykk på et sidenavn. Knappene øverst er forrige, play/pause og neste.
- Trykk på en oppføring for å åpne detaljer i en popup. Rotasjonen stopper da, og starter bare igjen med play.
- Nyhetsbåndet nederst veksler mellom «Siste døgn» (nye KEV-oppføringer, kritiske CVE-er, ransomware-ofre og varsler siste 24 timer) og «Norden» (nordiske ofre og NSM-varsler). Hvert element kan trykkes for detaljer. Båndet stopper når man holder over eller berører det, og mens en popup er åpen.
- Mandager fra kl. 06 vises et avisikon ved klokka. Det åpner en helgebulletin (fredag 16:00 – mandag 08:00) med nye KEV-oppføringer, kritiske CVE-er, ransomware-ofre (Norden uthevet), varsler og det som er fjernet fra kildene. `?bulletin` viser ikonet uansett dag, for testing.
- Sårbarheter har knappene «7 dager» og «1 år». Årsvisningen viser de 12 siste hele månedene etter CVSS v3. Tallene hentes én gang i måneden (fra den 1., fire måneder per kjøring) og lagres i mellomtiden.
- Hver liste har et søkefelt som filtrerer fra 3 tegn. KEV-listen søker i hele katalogen. Tastaturikonet åpner et flytende skjermtastatur som kan dras rundt.
- Tallene på Situasjon og gruppene, landene og sektorene på Ransomware kan trykkes for å se innholdet bak.
- Oppføringer som forsvinner fra kilden (fjernet fra KEV, trukket tilbake i NVD, fjernet fra en lekkasjeside) beholdes i 30 dager i lyserødt og kursiv. Pipelinen sammenligner med forrige publiserte `search.json`, og et plutselig stort frafall ignoreres som feil hos kilden.
- I popupen: sveip til venstre/høyre (eller pilene) for neste/forrige oppføring i samme liste. Kilde- og referanselenker åpnes i nytt vindu.
- Lange lister og tekster scrolles ved å sveipe opp eller med musehjul. Scrolling pauser rotasjonen.
- Tastatur: piltastene bytter side, `p` veksler play/pause og `Esc` lukker popup og søk.
- Siden ser etter nye data hvert minutt. Nye oppføringer markeres en kort stund.

## Lokalt

```sh
npm ci --ignore-scripts
npm run fetch   # henter data til public/data.json
npm run dev
```

Se [SECURITY.md](SECURITY.md) for sikkerhetsmodellen.
