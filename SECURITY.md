# Sikkerhetsmodell

Dashboardet er en statisk side. Den eneste veien inn for data er en GitHub Action som kjører hvert femte minutt i dette repoet.

## Ingen hemmeligheter

- Ingen API-nøkler, tokens eller secrets brukes, verken i koden, i Actions eller i nettleseren.
- Alle kilder er åpne og krever ikke autentisering.

## Pipeline (GitHub Actions)

- `permissions: {}` på workflow-nivå. Byggejobben får bare `contents: read`, og deploy-jobben bare `pages: write` og `id-token: write`.
- Alle actions er pinnet til full commit-SHA, ikke til tag.
- `persist-credentials: false` på checkout, så tokenet ikke blir liggende på disk.
- `npm ci --ignore-scripts` med låst `package-lock.json`. Ingen install-scripts kjøres.
- Workflowen trigges ikke av pull requests, så forks kan ikke kjøre kode med repoets rettigheter.
- Datainnhentingen (`scripts/`) bruker bare Node sin innebygde `fetch`, uten tredjepartspakker.
- Ingen commits fra workflowen. Data publiseres som Pages-artefakt, så historikken i repoet kan ikke endres av en kjøring.

## Validering av data

Upstream-data, særlig data fra lekkasjesider og RSS, behandles som fiendtlig input.

- Alle felt valideres mot forventet type og format (CVE-ID, ISO-dato, landkode, tall i gyldig område).
- Tekst renses: HTML-tagger, kontrolltegn og bidi-tegn fjernes, og lengden begrenses.
- Kildelenker (NVD, CISA, NSM, CERT-EU, ransomware.live) beholdes bare hvis de er `https:` til en eksplisitt allowlist av domener.
- Referanselenker (leverandørers advisories) tas bare fra CISA KEV og NVD. De må være `https:` til et vanlig domenenavn: ingen IP-adresser, porter eller brukernavn/passord i URL-en.
- Ofrenes egne domener, skjermbilder og lekkasjesider (onion) lenkes aldri.
- RSS med DTD eller entity-definisjoner avvises (XXE).
- Responsstørrelse og timeout er begrenset.
- Hvis en kilde feiler, brukes forrige versjon i inntil tre døgn (merket «mellomlagret»), ellers vises kilden som utilgjengelig.
- Hvis alle hovedkildene feiler, publiseres ingenting.
- Forrige publiserte versjon (`data.json`, `search.json`) brukes som reserve og som grunnlag for å oppdage fjernede oppføringer. Den går gjennom samme rensing som nye data, og et stort plutselig frafall regnes som feil hos kilden og gir ingen «fjernet»-markeringer.

## Nettleseren

- Streng Content Security Policy: `default-src 'none'`, og script, stil, font og data kun fra `'self'`. Ingen inline-script, ingen eksterne kall.
- Fonten er self-hosted. Ingen CDN, analytics eller tredjepartsressurser.
- All tekst rendres som tekst (Svelte escaper). `{@html}` brukes ikke.
- Lenker vises bare i detaljpopupen. De valideres på nytt i nettleseren og åpnes i nytt vindu med `rel="noopener noreferrer"` og `referrerpolicy="no-referrer"`, så den eksterne siden ikke får tilgang til dashboardet. Et sveip som starter på en lenke, åpner den ikke.
- `referrer: no-referrer`.

## Begrensninger

- GitHub Pages tillater ikke egne HTTP-headere. CSP settes derfor via `<meta>`, og `frame-ancestors` (clickjacking-beskyttelse) kan ikke settes. Siden har ingen handlinger som kan misbrukes ved innramming.
- Innholdet er ikke mer pålitelig enn kildene. Ofre oppgitt på lekkasjesider er ikke verifisert.
- Den viktigste gjenværende risikoen er at GitHub-kontoen kompromitteres. Bruk passkey eller 2FA.
