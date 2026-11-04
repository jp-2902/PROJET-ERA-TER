# Percorso dei dati (data flow)

Questo documento descrive tre funzionalità, indicando per ciascuna i **file del frontend, del backend e della base di dati** coinvolti, con il nome della funzione o della rotta da cercare nel file.

1. [Creare un nuovo account](#1-creare-un-nuovo-account)
2. [Pubblicare un'opera d'arte](#2-pubblicare-unopera-darte)
3. [Creare un certificato](#3-creare-un-certificato)

## Convenzioni comuni

- Il frontend (React) comunica con il backend (Express) in HTTP/JSON tramite Axios. L'indirizzo del backend è la variabile `VITE_API_URL`, letta in `frontend/src/api.js` (costante `API_URL`).
- L'istanza `api` di `frontend/src/api.js` aggiunge a ogni richiesta l'intestazione `Authorization: Bearer <token>`, leggendo il token da `localStorage` (blocco `api.interceptors.request`). Le rotte protette del backend la verificano con `authenticateToken` (`backend/middleware/authMiddleware.js`).
- Il backend è l'unico a parlare con MongoDB (tramite Mongoose); il frontend non vi accede mai.
- I file caricati (foto profilo, immagini delle opere, QR code) sono scritti su disco in `backend/uploads/`; in MongoDB è salvato solo il loro **percorso**.

### Codici di risposta HTTP

Ogni volta che il backend risponde, include un **codice di stato HTTP**: un numero a tre cifre che dice al frontend com'è andata la richiesta. Quelli usati in questi flussi:

| Codice | Nome | Significato nel progetto |
|---|---|---|
| **200** | OK | Richiesta riuscita (ad esempio il login) |
| **201** | Created | Risorsa creata (account, opera, certificato) |
| **400** | Bad Request | Dati inviati mancanti o non validi (campo vuoto, prezzo errato, opera non originale) |
| **401** | Unauthorized | Utente non autenticato: token assente, non valido o scaduto |
| **403** | Forbidden | Utente autenticato ma senza permesso: il ruolo non è quello richiesto (ad esempio non è `artist`) |
| **404** | Not Found | Elemento inesistente: opera non trovata, oppure non appartenente all'artista, oppure certificato inesistente |
| **409** | Conflict | Conflitto con dati già presenti: e-mail già registrata, immagine duplicata, opera già certificata |
| **500** | Internal Server Error | Errore imprevisto del server o del database |

I codici 4xx indicano un problema nella richiesta, il 5xx un problema del server.

### Numeri tecnici ricorrenti

| Valore | Dove | Significato |
|---|---|---|
| `10` in `bcrypt.hash(password, 10)` | Registrazione | "Costo" dell'hash: quante volte viene ripetuto il calcolo. Più è alto, più l'hash è lento da forzare |
| 5 MB | Registrazione | Dimensione massima della foto profilo |
| 10 MB | Pubblicazione opera | Dimensione massima dell'immagine dell'opera |
| 6 caratteri | Registrazione | Lunghezza minima della password (controllo del frontend) |
| 7 giorni | Login | Durata del token di accesso (JWT) |
| 1,8 s e 4 s | Registrazione | Attesa prima del reindirizzamento alla pagina di login (4 s per gli artisti, che devono leggere il codice artista) |
| 70% (`0.70`) | Pubblicazione opera | Soglia di somiglianza visiva oltre la quale un'immagine è rifiutata |
| 8 caratteri | Certificato | Parte casuale (esadecimale) dell'identificativo `MG-AAAA-XXXXXXXX` |

---

## 1. Creare un nuovo account

**Endpoint:** `POST /api/auth/register` (`multipart/form-data`, cioè un modulo che può contenere anche un file)

### 1.1 File coinvolti

| Livello | File | Cosa cercare | Ruolo |
|---|---|---|---|
| Frontend | `frontend/src/App.jsx` | rotta `path="/register"` | Associa l'indirizzo `/register` alla pagina `RegisterPage` |
| Frontend | `frontend/src/pages/RegisterPage.jsx` | gli `useState` all'inizio del componente | Stato del modulo: un campo per ogni dato, più `error`, `success`, `artistCode` |
| Frontend | `frontend/src/pages/RegisterPage.jsx` | controllo sulla foto profilo | Accetta solo JPG, PNG, WEBP, massimo 5 MB |
| Frontend | `frontend/src/pages/RegisterPage.jsx` | funzione `validate` | Controlli eseguiti nel browser prima dell'invio |
| Frontend | `frontend/src/pages/RegisterPage.jsx` | funzione `handleSubmit` | Costruisce il `FormData`, invia con `axios.post` e gestisce la risposta |
| Backend | `backend/routes/authRoutes.js` | configurazione `multer` (`upload`) | Salva `profilePhoto` in `uploads/`, limite 5 MB |
| Backend | `backend/routes/authRoutes.js` | `generateArtistCode`, `lettersRegex` | Codice artista e controllo sulle lettere dei nomi |
| Backend | `backend/routes/authRoutes.js` | `router.post("/register", ...)` | Rotta di registrazione: validazioni, hash, creazione, e-mail, risposta |
| Backend | `backend/routes/authRoutes.js` | `serializeUser` | Sceglie i campi dell'utente da restituire al frontend |
| Backend | `backend/utils/sendEmail.js` | funzione `sendWelcomeEmail` | Invia l'e-mail di benvenuto (Gmail, Nodemailer) |
| Base di dati | `backend/models/User.js` | schema `User` | Definisce la collezione `users` |

### 1.2 Sequenza

```mermaid
sequenceDiagram
    actor U as Utente
    participant FE as RegisterPage.jsx
    participant API as authRoutes.js
    participant FS as uploads/
    participant DB as MongoDB users
    participant GM as Gmail SMTP

    U->>FE: Compila il modulo (ruolo user o artist)
    FE->>FE: validate()
    FE->>API: POST /api/auth/register (FormData) tramite handleSubmit
    API->>FS: multer salva profilePhoto
    API->>API: validazioni dei campi
    API->>DB: User.findOne(email)
    alt e-mail già registrata
        API-->>FE: 409 Conflict
    else nuovo account
        API->>API: bcrypt.hash
        API->>DB: artistCode univoco se artist
        API->>DB: User.create
        API->>GM: sendWelcomeEmail
        API-->>FE: 201 Created con user e artistCode
    end
    FE-->>U: Messaggio di successo
    FE->>FE: reindirizza a /login
```

### 1.3 Passo per passo

1. **Rotta e pagina.** L'utente apre `/register`; `App.jsx` mostra `RegisterPage`.
2. **Compilazione.** I dati sono salvati nello stato React. Per il ruolo `artist` compaiono anche nome d'artista, biografia, specialità, data e luogo di nascita e la foto profilo.
3. **Validazione nel browser.** `validate` controlla campi obbligatori, lettere nei nomi, formato del telefono, password di almeno 6 caratteri, conferma identica e condizioni accettate. Se qualcosa non va, l'invio si ferma e il messaggio è mostrato all'utente.
4. **Costruzione della richiesta.** `handleSubmit` crea un `FormData` (necessario perché la foto è un file) e vi aggiunge tutti i campi. Le condizioni sono inviate **due volte**, con i nomi `termsAccepted` e `acceptedTerms`.
5. **Invio.** `axios.post` chiama `${API_URL}/api/auth/register`. Qui si usa `axios` direttamente e non l'istanza `api`, perché non esiste ancora un token.
6. **Ricezione nel backend.** La rotta `router.post("/register")` passa prima da `multer`, che salva la foto in `backend/uploads/` (massimo 5 MB, solo JPG, PNG e WEBP).
7. **Controlli.** Campi obbligatori, solo lettere nei nomi, lunghezza della password, condizioni accettate e, per un artista, nome d'artista, biografia, specialità, nascita e foto. Se un controllo fallisce, il backend risponde **400** (dati non validi).
8. **Unicità dell'e-mail.** `User.findOne` cerca l'e-mail in minuscolo; se esiste, risposta **409** (conflitto: e-mail già registrata).
9. **Hash della password.** `bcrypt.hash(password, 10)`: la password in chiaro non viene mai salvata.
10. **Codice artista.** Per un artista, un ciclo con `generateArtistCode` produce `MG-ART-XXXXXX` e si ripete finché il codice è univoco.
11. **Scrittura in MongoDB.** `User.create` crea il documento (vedere 1.4).
12. **E-mail di benvenuto.** `sendWelcomeEmail` invia l'e-mail tramite Gmail; se fallisce, l'errore viene ignorato e l'account resta creato.
13. **Risposta.** **201** (creato) con l'utente serializzato da `serializeUser`, **senza token**.
14. **Ritorno al frontend.** `handleSubmit` legge `artistCode`, mostra il messaggio di successo e dopo 1,8 secondi (4 per gli artisti) porta a `/login`. Se la risposta è un errore, il blocco `catch` mostra il `message` inviato dal backend.

**Nota:** il token JWT **non viene emesso alla registrazione**, ma al login (`router.post("/login")` in `authRoutes.js`): `User.findOne` per trovare l'account, `bcrypt.compare` per verificare la password, `jwt.sign` per creare il token (valido 7 giorni), `LoginEvent.create` per registrare l'accesso, poi risposta **200** (OK). Il frontend salva il token in `localStorage` e l'interceptor di `api.js` lo allega alle richieste successive.

### 1.4 Cosa viene scritto nella base di dati

Collezione **`users`** (modello `backend/models/User.js`).

| Campo | Valore scritto |
|---|---|
| `firstName`, `lastName`, `phone`, `country`, `city`, `address` | Dal modulo, senza spazi iniziali e finali |
| `email` | In minuscolo; indice **univoco** |
| `password` | Hash bcrypt |
| `role` | `user` o `artist` (predefinito `user`) |
| `artistCode` | `MG-ART-XXXXXX` per gli artisti, altrimenti `null`; univoco |
| `profileImage` | `/uploads/<nome del file>` oppure `""` |
| Campi artista | `artistName`, `bio`, `specialty`, `birthDate`, `birthPlace`, `birthCountry` (solo se `artist`) |
| `isActive` | `true` (predefinito) |
| `artistApproved` | `true` (predefinito): un artista è approvato d'ufficio |
| `createdAt`, `updatedAt` | Aggiunti da Mongoose (opzione `timestamps`) |

### 1.5 Errori possibili

| Situazione | Codice |
|---|---|
| Campo mancante o non valido | **400** |
| E-mail già registrata | **409** |
| Errore del server o del database | **500** |
| Invio dell'e-mail di benvenuto fallito | Nessun errore per l'utente: l'account è comunque creato |

---

## 2. Pubblicare un'opera d'arte

**Endpoint:** `POST /api/artworks` (`multipart/form-data`, campo `image`), riservato al ruolo `artist`.

### 2.1 File coinvolti

| Livello | File | Cosa cercare | Ruolo |
|---|---|---|---|
| Frontend | `frontend/src/App.jsx` | rotta `path="/artist-studio"` | Rotta protetta che mostra `ArtistStudioPage` |
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | funzione `handleImageChange` | Accetta solo JPG, PNG, WEBP |
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | funzione `handleSubmit` | Costruisce il `FormData` (campi del modulo + `image`) e chiama `api.post("/api/artworks", formData)` |
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | blocco `catch` di `handleSubmit` | Legge il campo `code` dell'errore e mostra un messaggio specifico per i duplicati |
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | funzione `loadArtworks` | Ricarica l'elenco delle opere dopo la pubblicazione |
| Frontend | `frontend/src/api.js` | `api.interceptors.request` | Aggiunge il token a ogni richiesta |
| Backend | `backend/routes/artworkRoutes.js` | configurazione `multer` (`upload`, `uploadDirectory`) | Cartella `uploads/artworks`, limite 10 MB, solo JPG, PNG, WEBP |
| Backend | `backend/routes/artworkRoutes.js` | `router.post("/", ...)` | Rotta e catena di middleware: `authenticateToken`, `requireRoles`, `upload.single("image")`, `rejectExactDuplicateImage`, `rejectVisualDuplicateImage` |
| Backend | `backend/middleware/authMiddleware.js` | `authenticateToken`, `requireRoles` | Verifica del token e del ruolo `artist` |
| Backend | `backend/middleware/exactDuplicateMiddleware.js` | `rejectExactDuplicateImage` | Duplicato esatto (SHA-256) |
| Backend | `backend/services/imageHashService.js` | `calculateFileSha256` | Calcolo dell'impronta del file |
| Backend | `backend/middleware/visualDuplicateMiddleware.js` | `rejectVisualDuplicateImage`, costante `VISUAL_DUPLICATE_THRESHOLD` | Duplicato visivo (CLIP, soglia 70%) |
| Backend | `backend/services/visualEmbeddingService.js` | `generateImageEmbedding`, `cosineSimilarity`, `similarityPercentage` | Modello `Xenova/clip-vit-base-patch32` e confronto tra immagini |
| Backend | `backend/routes/artworkRoutes.js` | corpo di `router.post("/")`, chiamata `Artwork.create` | Validazione dei campi e creazione dell'opera |
| Base di dati | `backend/models/Artwork.js` | schema `Artwork`, indici in fondo al file | Definisce la collezione `artworks` |

### 2.2 Sequenza

```mermaid
sequenceDiagram
    actor A as Artista
    participant FE as ArtistStudioPage.jsx
    participant MW as Middleware
    participant FS as uploads/artworks
    participant CLIP as Modello CLIP
    participant DB as MongoDB artworks

    A->>FE: Compila il modulo e sceglie l'immagine
    FE->>MW: POST /api/artworks + token tramite handleSubmit
    MW->>MW: authenticateToken e requireRoles artist
    MW->>FS: multer salva l'immagine
    MW->>MW: rejectExactDuplicateImage calcola lo SHA-256
    MW->>DB: cerca imageSha256 uguale
    alt immagine identica
        MW->>FS: elimina il file
        MW-->>FE: 409 Conflict EXACT_ARTWORK_DUPLICATE
    else immagine nuova
        MW->>CLIP: rejectVisualDuplicateImage genera l'embedding
        MW->>DB: legge gli imageEmbedding esistenti
        MW->>MW: similarità coseno contro la soglia 70 percento
        alt simile al 70 percento o più
            MW->>FS: elimina il file
            MW-->>FE: 409 Conflict VISUAL_ARTWORK_DUPLICATE
        else accettata
            MW->>DB: Artwork.create
            MW-->>FE: 201 Created
        end
    end
    FE-->>A: Conferma o messaggio di errore
```

### 2.3 Passo per passo

1. **Pagina.** L'artista apre `/artist-studio` (`App.jsx`), rotta protetta che richiede il login.
2. **Scelta dell'immagine.** `handleImageChange` accetta solo `image/jpeg`, `image/png`, `image/webp`.
3. **Invio.** `handleSubmit` costruisce un `FormData`: ogni campo del modulo (i booleani come testo) più `image`. Poi `api.post("/api/artworks", formData)`; il token è aggiunto da `api.js`.
4. **Autenticazione e ruolo.** `authenticateToken` verifica il token con `JWT_SECRET` e ricava l'identità dell'utente; se il token manca, non è valido o è scaduto, risposta **401** (non autenticato). `requireRoles("artist")` lascia passare solo gli artisti; per un altro ruolo, risposta **403** (permesso negato).
5. **Salvataggio del file.** `upload.single("image")` scrive l'immagine in `backend/uploads/artworks/`, con limite di 10 MB.
6. **Controllo del duplicato esatto** (`rejectExactDuplicateImage`): calcola lo SHA-256 del file e cerca un'opera con lo stesso `imageSha256`. Se la trova, elimina il file appena caricato e risponde **409** (conflitto) con codice `EXACT_ARTWORK_DUPLICATE`. Altrimenti salva l'impronta in `req.imageSha256` e prosegue.
7. **Controllo del duplicato visivo** (`rejectVisualDuplicateImage`): genera l'embedding CLIP dell'immagine, carica gli embedding delle opere esistenti, calcola la similarità coseno con ciascuna e tiene la migliore. La soglia è la costante `VISUAL_DUPLICATE_THRESHOLD = 0.70` (non è una variabile d'ambiente).
   - Se la similarità è **70% o più**: elimina il file e risponde **409** (conflitto) con codice `VISUAL_ARTWORK_DUPLICATE`, la percentuale e l'opera corrispondente.
   - Altrimenti, o se non esistono altre opere da confrontare, salva `req.imageEmbedding` e `req.aiAuthenticationCheck` (stato `Accepted`) e prosegue.
8. **Validazione dei campi.** Si verifica che l'artista esista (`User.findById`, altrimenti **404**: non trovato), che titolo, descrizione, categoria e prezzo siano presenti, che l'immagine ci sia e che prezzo e anno siano validi (altrimenti **400**: dati non validi).
9. **Scrittura in MongoDB.** `Artwork.create` con i dati del modulo e i risultati dei middleware (vedere 2.4).
10. **Risposta.** **201** (creato). Il frontend mostra il successo e richiama `loadArtworks` per aggiornare l'elenco.
11. **In caso di errore.** Il blocco `catch` di `handleSubmit` legge il campo `code` della risposta e mostra un messaggio specifico: duplicato esatto (con il titolo dell'opera già registrata) oppure duplicato visivo (con la percentuale di somiglianza).

### 2.4 Cosa viene scritto nella base di dati

Collezione **`artworks`** (modello `backend/models/Artwork.js`).

| Campo | Valore scritto |
|---|---|
| `artist`, `artistCode`, `artistName` | Dall'artista autenticato (`artist` è un riferimento alla collezione `users`) |
| `title`, `description`, `story`, `inspiration`, `category`, `price`, `year`, `dimensions`, `country` | Dal modulo |
| `image` | `/uploads/artworks/<nome del file>` (solo il percorso, il file è su disco) |
| `imageSha256` | Impronta SHA-256 del file, in minuscolo |
| `imageEmbedding` | Elenco di numeri (embedding CLIP) usato per i confronti futuri |
| `aiAuthenticationCheck` | `{ similarityScore, status: "Accepted", matchedArtwork, model, checkedAt }` |
| `isOriginal` | `true`, salvo se il modulo invia `"false"` |
| `available`, `sold`, `soldAt`, `published` | `true`, `false`, `null`, `true` |
| `certificate` | Sotto-documento con stato `Not certified` (predefinito) |
| `createdAt`, `updatedAt` | Aggiunti da Mongoose |

Indici (in fondo a `Artwork.js`): ricerca testuale su titolo, artista, descrizione e categoria; indice su `imageSha256` (**non univoco**: l'unicità è garantita solo dal middleware); indici su `certificate.certificateId` e `certificate.sha256`.

### 2.5 Errori possibili

| Situazione | Codice |
|---|---|
| Token assente, non valido o scaduto | **401** |
| Ruolo diverso da `artist` | **403** |
| Immagine identica a una già registrata | **409**, codice `EXACT_ARTWORK_DUPLICATE` |
| Immagine visivamente simile (70% o più) | **409**, codice `VISUAL_ARTWORK_DUPLICATE` |
| Campi obbligatori o immagine mancanti, prezzo o anno non validi | **400** |
| Account artista non trovato | **404** |
| File non JPG, PNG, WEBP o oltre 10 MB | Rifiutato da `multer` |
| Errore del server o del database | **500** |

---

## 3. Creare un certificato

**Endpoint di creazione:** `POST /api/artworks/:id/certificate`, riservato all'artista **proprietario** dell'opera (`:id` è l'identificativo dell'opera).
**Endpoint di verifica pubblica:** `GET /api/artworks/certificate/:certificateId` (senza login).

### 3.1 File coinvolti

| Livello | File | Cosa cercare | Ruolo |
|---|---|---|---|
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | pulsante "Create certificate" e collegamento "View public certificate" | Il pulsante compare solo per le opere originali; il collegamento porta a `/c/<certificateId>` |
| Frontend | `frontend/src/pages/ArtistStudioPage.jsx` | funzione `createCertificate` | Chiama `api.post(`/api/artworks/${artwork._id}/certificate`)`, aggiorna l'opera nell'elenco e mostra il messaggio |
| Frontend | `frontend/src/App.jsx` | rotte `/c/:certificateId` e `/certificate/:certificateId` | Rotte pubbliche che mostrano `CertificatePage` |
| Frontend | `frontend/src/pages/CertificatePage.jsx` | `useEffect` con `loadCertificate` | Chiama `api.get(`/api/artworks/certificate/${certificateId}`)` |
| Frontend | `frontend/src/pages/CertificatePage.jsx` | costante `valid` e indirizzi di immagine e QR code | Mostra se il certificato è valido e compone gli indirizzi dei file |
| Backend | `backend/routes/artworkRoutes.js` | `router.post("/:id/certificate", ...)` | Rotta di creazione, con `authenticateToken` e `requireRoles` |
| Backend | `backend/routes/artworkRoutes.js` | `Artwork.findOne`, `isArtworkCertified` | Controlli di proprietà e di stato |
| Backend | `backend/services/certificateService.js` | `generateCertificateId`, `generateArtworkHash`, `getPublicSiteUrl`, `createVerificationUrl`, `createCertificateData` | Identificativo, impronta, URL di verifica |
| Backend | `backend/services/qrCodeService.js` | `generateCertificateQRCode` | Scrive il PNG del QR code in `uploads/certificates/` |
| Backend | `backend/routes/artworkRoutes.js` | blocco `catch` della rotta | Imposta lo stato `Failed` in caso di errore |
| Backend | `backend/routes/artworkRoutes.js` | `router.get("/certificate/:certificateId")` | Rotta pubblica di verifica |
| Base di dati | `backend/models/Artwork.js` | `certificateSchema` e campo `certificate` | Sotto-documento dentro `artworks` |

### 3.2 Sequenza

```mermaid
sequenceDiagram
    actor A as Artista
    participant FE as ArtistStudioPage.jsx
    participant API as artworkRoutes.js
    participant CS as certificateService.js
    participant QR as qrCodeService.js
    participant FS as uploads
    participant DB as MongoDB artworks
    actor V as Visitatore
    participant CP as CertificatePage.jsx

    A->>FE: Clicca Create certificate
    FE->>API: POST /api/artworks/:id/certificate + token tramite createCertificate
    API->>API: authenticateToken e requireRoles artist
    API->>DB: Artwork.findOne con id e artist = utente
    alt non trovata o non proprietario
        API-->>FE: 404 Not Found
    else non originale
        API-->>FE: 400 Bad Request
    else già certificata
        API-->>FE: 409 Conflict
    else idonea
        API->>DB: certificate.status = Pending
        API->>CS: createCertificateData
        CS->>FS: legge l'immagine
        CS-->>API: certificateId, sha256, verificationUrl
        API->>QR: generateCertificateQRCode
        QR->>FS: scrive uploads/certificates PNG
        API->>DB: status = Authenticated e dati del certificato
        API-->>FE: 201 Created con l'opera aggiornata
    end
    FE-->>A: Certificato creato
    V->>CP: Apre /c/:certificateId o legge il QR code
    CP->>API: GET /api/artworks/certificate/:certificateId
    API->>DB: cerca certificate.certificateId
    API-->>CP: valid, certificato e opera
```

### 3.3 Passo per passo

1. **Pulsante.** Nell'atelier, per ogni opera con `isOriginal` vero compare "Create certificate"; se il certificato esiste già, compare il collegamento al certificato pubblico `/c/<certificateId>`.
2. **Richiesta.** `createCertificate` mostra lo stato di caricamento e invia `api.post` con il token, senza corpo.
3. **Autenticazione.** `authenticateToken` (401 se il token manca, non è valido o è scaduto) e `requireRoles("artist")` (403 se il ruolo non è artista).
4. **Controlli di proprietà e idoneità:**
   - `Artwork.findOne({ _id: req.params.id, artist: req.userId })`: se l'opera non esiste o appartiene a un altro artista, **404** (non trovata);
   - se `isOriginal` è falso, **400** ("Only original artworks can be authenticated");
   - se già certificata (`isArtworkCertified`), **409** (conflitto: "This artwork is already authenticated").
5. **Stato `Pending`.** `certificate.status = "Pending"` e `save()`.
6. **Dati del certificato** (`createCertificateData` in `certificateService.js`):
   - **identificativo** `MG-<anno>-<8 caratteri esadecimali casuali>` (`generateCertificateId`);
   - **impronta SHA-256** (`generateArtworkHash`) calcolata su due parti insieme: i **byte dell'immagine** e un JSON con `artworkId`, `artistId`, `artistName`, `artistCode`, `title`, `description`, `story`, `inspiration`, `category`, `year`, `dimensions`, `country`, `isOriginal`. Se cambia l'immagine o uno di questi dati, l'impronta cambia;
   - **URL di verifica** `<PUBLIC_SITE_URL>/c/<certificateId>` (`createVerificationUrl`); `PUBLIC_SITE_URL` ricade su `FRONTEND_URL` e poi su `http://localhost:5173`.
7. **QR code.** `generateCertificateQRCode` scrive un PNG in `backend/uploads/certificates/` e restituisce il percorso `/uploads/certificates/<file>`.
8. **Salvataggio.** `enabled = true`, `authenticated = true`, `status = "Authenticated"`, `certificateId`, `sha256`, `verificationUrl`, `qrCodePath`, `certifiedAt`, `revokedAt = null`; poi `save()`.
9. **Risposta.** **201** (creato) con l'opera aggiornata. Il frontend sostituisce l'opera nell'elenco e mostra "Digital certificate created successfully."
10. **In caso di errore.** Il blocco `catch` della rotta imposta `status = "Failed"` e `authenticated = false`; il frontend mostra il messaggio ricevuto.
11. **Verifica pubblica.** Chi apre `/c/<certificateId>` (o scansiona il QR code) carica `CertificatePage`, che chiama `GET /api/artworks/certificate/:certificateId`. Il backend normalizza l'identificativo in maiuscolo, cerca l'opera per `certificate.certificateId`, carica i dati pubblici dell'artista e risponde con `valid`, il certificato e l'opera. Se l'identificativo non esiste risponde **404** con `valid: false`. Il certificato è **valido** solo se `authenticated === true` **e** `status === "Authenticated"`: un certificato revocato dall'amministratore risulta non valido.

### 3.4 Cosa viene scritto nella base di dati

Non esiste una collezione separata: il certificato è un sotto-documento `certificate` dentro il documento dell'opera, nella collezione **`artworks`** (`certificateSchema` in `Artwork.js`).

| Campo | Valore |
|---|---|
| `certificate.status` | `Not certified` (predefinito) → `Pending` → `Authenticated`, oppure `Failed`; esiste anche `Revoked` |
| `certificate.enabled`, `certificate.authenticated` | `true` e `true` a creazione riuscita |
| `certificate.certificateId` | `MG-AAAA-XXXXXXXX` |
| `certificate.sha256` | Impronta di immagine e metadati |
| `certificate.verificationUrl` | `<sito>/c/<certificateId>` |
| `certificate.qrCodePath` | `/uploads/certificates/<file>.png` |
| `certificate.certifiedAt`, `certificate.revokedAt` | Data di creazione, `null` |

Il PNG del QR code è un file su disco, non un dato in MongoDB. La revoca spetta all'amministratore: `PATCH /api/admin/artworks/:id/certificate/revoke` (`backend/routes/adminRoutes.js`).

### 3.5 Errori possibili

| Situazione | Codice |
|---|---|
| Token assente, non valido o scaduto | **401** |
| Ruolo diverso da `artist` | **403** |
| Opera inesistente o appartenente a un altro artista | **404** |
| Opera non originale | **400** |
| Opera già certificata | **409** |
| Errore nella generazione | **500**, stato del certificato `Failed` |
| Identificativo inesistente (verifica pubblica) | **404**, con `valid: false` |

> **Stato attuale:** il certificato è **digitale** (SHA-256, QR code e pagina di verifica). L'ancoraggio sulla blockchain (NFT, IPFS) non è ancora collegato: `nftService.js` e `ipfsService.js` esistono, ma nessuna rotta li richiama.

---

## Riepilogo: dove finiscono i dati

| Funzionalità | Collezione MongoDB | File su disco |
|---|---|---|
| Creare un account | `users` | `uploads/<foto profilo>` (solo artisti) |
| Pubblicare un'opera | `artworks` (`imageSha256`, `imageEmbedding`, `aiAuthenticationCheck`) | `uploads/artworks/<immagine>` |
| Creare un certificato | `artworks` (sotto-documento `certificate`) | `uploads/certificates/<qr>.png` |
