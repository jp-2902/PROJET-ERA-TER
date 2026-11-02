# MESSINA GALLERY — PROJET ERA-TER

Piattaforma web multi-utente dedicata all'arte.

Gli artisti possono pubblicare e gestire le proprie opere, mentre visitatori e collezionisti possono scoprire artisti, consultare il catalogo, acquistare opere e verificare certificati digitali.

La piattaforma integra anche un sistema di controllo dell'autenticità delle immagini:

- rilevamento di copie identiche tramite **SHA-256**;
- rilevamento di immagini visivamente simili tramite **CLIP + similarità coseno**;
- certificato digitale con identificativo, impronta, QR code e pagina pubblica di verifica;
- integrazione **NFT su Ethereum Sepolia** in fase di completamento.

**Autore:** Jean Philippe Ayangma Messina

---

## Indice

1. [Panoramica](#1-panoramica)
2. [Documentazione tecnica](#2-documentazione-tecnica)
3. [Ruoli e funzionalità](#3-ruoli-e-funzionalità)
4. [Architettura del sistema](#4-architettura-del-sistema)
5. [Stack tecnico](#5-stack-tecnico)
6. [Struttura del repository](#6-struttura-del-repository)
7. [MongoDB](#7-mongodb)
8. [Installazione](#8-installazione)
9. [Primo utilizzo](#9-primo-utilizzo)
10. [Comandi disponibili](#10-comandi-disponibili)
11. [API](#11-api)
12. [Modelli dati](#12-modelli-dati)
13. [Autenticità delle opere](#13-autenticità-delle-opere)
14. [Test](#14-test)
15. [Sicurezza](#15-sicurezza)
16. [Risoluzione dei problemi](#16-risoluzione-dei-problemi)
17. [Stato di avanzamento](#17-stato-di-avanzamento)

---

## 1. Panoramica

Messina Gallery è una piattaforma web pensata per mettere in relazione:

- **visitatori**;
- **collezionisti**;
- **artisti**;
- **amministratori**.

L'obiettivo è offrire uno spazio unico per:

- presentare opere d'arte;
- gestire profili artista;
- acquistare opere;
- creare collezioni;
- gestire ordini;
- controllare l'autenticità visiva delle immagini;
- generare certificati digitali;
- preparare una futura certificazione tramite blockchain e NFT.

---

## 2. Documentazione tecnica

| Documento | Contenuto |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architettura del sistema, componenti e Deployment Diagram |
| [DATA_FLOWS.md](docs/DATA_FLOWS.md) | Flussi dati: account, pubblicazione opera, certificato |
| [ENVIRONMENT.md](docs/ENVIRONMENT.md) | Variabili d'ambiente e configurazione |

---

## 3. Ruoli e funzionalità

Il ruolo dell'utente è salvato nel campo `role`.

Valori principali:

```text
user
artist
admin
```

| Ruolo | Funzionalità principali | Pagine principali |
|---|---|---|
| Visitatore | Consultare home, galleria, catalogo, artisti, collezioni, opere e certificati | `Home`, `Gallery`, `ProductsPage`, `ArtistsPage`, `ArtistProfilePage`, `CollectionsPage`, `ArtworkDetailsPage`, `CertificatePage` |
| Collezionista (`user`) | Registrazione, login, profilo, carrello, ordini, pagamento, storico ordini, supporto | `RegisterPage`, `LoginPage`, `ProfilePage`, `CartPage`, `CheckoutPage`, `PaymentPage`, `OrdersPage` |
| Artista (`artist`) | Tutto ciò che fa il collezionista + gestione opere, collezioni, certificati, vendite | `ArtistStudioPage`, `ArtistSalesPage` |
| Amministratore (`admin`) | Dashboard, analytics, gestione utenti, artisti, opere, ordini e supporto | `AdminDashboardPage`, `AdminUsersPage`, `AdminArtistsPage`, `AdminArtworksPage`, `AdminOrdersPage`, `AdminSupportPage` |

---

## 4. Architettura del sistema

```mermaid
flowchart TD
    U[Utente] --> F[Frontend React / Vite]
    F -->|HTTP + Axios + JWT| B[Backend Node.js / Express]
    B -->|Mongoose| M[(MongoDB)]
    B --> I[Storage immagini]
    B --> C[Servizi certificati / QR]
    B --> A[Controllo immagini SHA-256 + CLIP]
    B --> E[Ethereum Sepolia]
```

```mermaid
sequenceDiagram
    participant U as Utente
    participant F as Frontend
    participant B as Backend
    participant D as MongoDB

    U->>F: Interazione con l'interfaccia
    F->>B: Richiesta HTTP + JWT
    B->>D: Lettura / scrittura dati
    D-->>B: Risultato
    B-->>F: Risposta JSON
    F-->>U: Aggiornamento interfaccia
```

Il frontend **non comunica mai direttamente con MongoDB**.

---

## 5. Stack tecnico

| Livello | Tecnologie |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, ethers, `@react-three/fiber` |
| Backend | Node.js, Express 5, Mongoose, JWT, bcryptjs, multer, Nodemailer |
| AI / Vision | `@huggingface/transformers`, CLIP |
| Database | MongoDB |
| Blockchain | Ethereum Sepolia, Solidity, Hardhat |
| Certificati | QR Code, hashing |
| Servizi esterni | Gmail SMTP, Hugging Face, RPC Sepolia |
| Futuro | Pinata / IPFS |

---

## 6. Struttura del repository

```text
PROJET-ERA-TER/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── context/
│   │   ├── services/
│   │   ├── api.js
│   │   └── App.jsx
│   └── .env.example
│
├── backend/
│   ├── server.js
│   ├── config/
│   ├── routes/
│   ├── middleware/
│   ├── models/
│   ├── services/
│   ├── utils/
│   ├── scripts/
│   ├── tests/
│   ├── blockchain/
│   ├── uploads/
│   └── .env.example
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATA_FLOWS.md
│   └── ENVIRONMENT.md
│
└── README.md
```

---

## 7. MongoDB

MongoDB viene utilizzato come database documentale.

Il backend usa **Mongoose** per definire la struttura dei dati.

### Database

```text
messina_gallery
```

### Collezioni principali

```text
users
artworks
collections
orders
loginevents
supportrequests
```

```mermaid
flowchart LR
    F[Frontend] --> B[Backend Express]
    B --> U[(users)]
    B --> A[(artworks)]
    B --> O[(orders)]
    B --> C[(collections)]
    B --> L[(loginevents)]
    B --> S[(supportrequests)]
```

Nel file `backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/messina_gallery
```

Verifica:

```bash
mongosh
```

```javascript
use messina_gallery
show collections
db.users.find().pretty()
```

---

## 8. Installazione

### Prerequisiti

| Strumento | Requisito |
|---|---|
| Git | versione recente |
| Node.js | 18 o superiore |
| npm | incluso con Node |
| MongoDB | Community Edition |
| Internet | necessario al primo download del modello CLIP |

### Clonare il progetto

```bash
git clone https://github.com/jp-2902/PROJET-ERA-TER.git
cd PROJET-ERA-TER
```

### Avviare MongoDB

macOS:

```bash
brew services start mongodb-community
```

Linux:

```bash
sudo systemctl start mongod
```

Windows: avviare il servizio `MongoDB Server`.

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Configurazione minima:

```env
PORT=5001
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/messina_gallery
JWT_SECRET=<stringa_segreta>
```

Generare `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Avviare:

```bash
npm run dev
```

Backend:

```text
http://localhost:5001
```

Health check:

```text
http://localhost:5001/api/health
```

### Frontend

In un secondo terminale:

```bash
cd frontend
npm install
cp .env.example .env
```

Impostare:

```env
VITE_API_URL=http://localhost:5001
```

Avviare:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

## 9. Primo utilizzo

### Collezionista

Aprire:

```text
http://localhost:5173/register
```

Scegliere il ruolo `user`.

### Artista

Scegliere il ruolo `artist`.

Sono richiesti anche:

- nome artista;
- biografia;
- specialità;
- data di nascita;
- luogo di nascita;
- foto profilo.

Alla registrazione viene generato un codice simile a:

```text
MG-ART-A1B2C3
```

### Amministratore

```bash
cd backend
node scripts/promoteAdmin.js
```

---

## 10. Comandi disponibili

### Backend

| Comando | Funzione |
|---|---|
| `npm run dev` | Avvia il backend con nodemon |
| `npm start` | Avvia il backend senza riavvio automatico |
| `npm test` | Tutti i test |
| `npm run test:unit` | Test unitari |
| `npm run test:integration` | Test di integrazione |

### Frontend

| Comando | Funzione |
|---|---|
| `npm run dev` | Avvia Vite |
| `npm run build` | Build di produzione |
| `npm run preview` | Anteprima build |
| `npm run lint` | Controllo ESLint |

### Script backend

| Script | Funzione |
|---|---|
| `promoteAdmin.js` | Promuove un utente ad admin |
| `backfillImageSha256.js` | Genera SHA-256 per opere esistenti |
| `backfillImageEmbeddings.js` | Genera embedding CLIP |
| `compareArtworkEmbeddings.js` | Confronta embedding |
| `createVisualSimilarityTestImages.js` | Genera immagini di test |
| `testVisualSimilarityTransformations.js` | Verifica similarità dopo trasformazioni |

---

## 11. API

Tutte le API iniziano con `/api`.

Le rotte protette richiedono:

```http
Authorization: Bearer <token>
```

| Prefisso | Endpoint principali |
|---|---|
| `/api/health` | `GET /` |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `PUT /profile`, `POST /forgot-password`, `POST /reset-password/:token` |
| `/api/artworks` | `GET /`, `GET /mine`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, certificati |
| `/api/orders` | `POST /`, `GET /mine`, `GET /artist-sales`, `GET /:id` |
| `/api/artists` | `GET /`, `GET /me`, `PUT /me`, `GET /:id` |
| `/api/collections` | CRUD collezioni e gestione opere |
| `/api/support` | supporto utente e admin |
| `/api/admin` | dashboard, analytics, utenti, artisti, opere, ordini |

### API Admin principali

```text
GET    /api/admin/dashboard
GET    /api/admin/analytics
GET    /api/admin/analytics/rankings
GET    /api/admin/users
PATCH  /api/admin/users/:id/status
GET    /api/admin/artists
PATCH  /api/admin/artists/:id/approval
GET    /api/admin/artworks
PATCH  /api/admin/artworks/:id/publication
PATCH  /api/admin/artworks/:id/certificate/revoke
GET    /api/admin/orders
PATCH  /api/admin/orders/:id/status
PATCH  /api/admin/orders/:id/payment-status
```

---

## 12. Modelli dati

| Modello | Contenuto |
|---|---|
| `User` | Email, password hash, ruolo, profilo, codice artista |
| `Artwork` | Metadati opera, immagine, SHA-256, embedding CLIP, certificato, artista |
| `Collection` | Raccolta di opere di un artista |
| `Order` | Acquirente, opere, stato ordine e pagamento |
| `LoginEvent` | Registro accessi |
| `SupportRequest` | Richieste di supporto e risposte |

```mermaid
erDiagram
    USER ||--o{ ARTWORK : pubblica
    USER ||--o{ ORDER : effettua
    USER ||--o{ LOGIN_EVENT : genera
    USER ||--o{ COLLECTION : crea
    COLLECTION }o--o{ ARTWORK : contiene
    ORDER }o--o{ ARTWORK : contiene
```

---

## 13. Autenticità delle opere

### SHA-256

```mermaid
flowchart LR
    I[Immagine caricata] --> H[SHA-256]
    H --> C{Hash già presente?}
    C -->|Sì| R[Rifiuto]
    C -->|No| V[Controllo CLIP]
```

### CLIP

```mermaid
flowchart LR
    I[Immagine] --> E[Embedding CLIP]
    E --> S[Similarità coseno]
    S --> T{Somiglianza >= soglia?}
    T -->|Sì| R[Rifiuto]
    T -->|No| A[Opera accettata]
```

Campi principali:

```text
imageSha256
imageEmbedding
aiAuthenticationCheck
```

---

## 14. Test

### Test unitari

```bash
cd backend
npm run test:unit
```

File:

```text
tests/unit/imageAuthentication.test.js
```

### Test di integrazione

```bash
npm run test:integration
```

File:

```text
tests/integration/api.integration.test.js
```

---

## 15. Sicurezza

I file `.env` non devono essere caricati su GitHub.

```text
backend/.env
frontend/.env
backend/blockchain/.env
```

Nel repository devono esserci solo file `.env.example`.

Non versionare mai:

- password;
- JWT secret;
- chiavi private;
- token;
- chiavi blockchain.

Prima di ogni commit:

```bash
git status
```

---

## 16. Risoluzione dei problemi

| Problema | Causa probabile | Soluzione |
|---|---|---|
| `VITE_API_URL is missing` | `.env` frontend assente | Creare `.env` da `.env.example` |
| MongoDB connection error | MongoDB fermo o URI errato | Avviare MongoDB e controllare `MONGO_URI` |
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB non attivo | Avviare il servizio |
| `ECONNREFUSED ::1:27017` | uso di `localhost` | usare `127.0.0.1` |
| `EADDRINUSE` | porta backend occupata | cambiare `PORT` |
| CORS error | `FRONTEND_URL` errato | correggere URL |
| Modifiche `.env` non applicate | processo non riavviato | riavviare backend/frontend |
| Prima analisi CLIP lenta | download modello | attendere il primo download |
| Email non ricevuta | configurazione SMTP | controllare credenziali Gmail |
| Pagamento Sepolia fallisce | rete o RPC errati | controllare MetaMask / Sepolia |
| Immagini mancanti | `uploads/` non versionata | ricaricare le immagini |
| `npm install` fallisce | Node troppo vecchio | Node 18+ |

---

## 17. Stato di avanzamento

### Funzionante

- registrazione;
- login;
- ruoli `user`, `artist`, `admin`;
- profili utente e artista;
- pubblicazione e gestione opere;
- collezioni;
- catalogo;
- carrello;
- ordini;
- amministrazione;
- supporto;
- analytics admin;
- storico accessi;
- rilevamento duplicati SHA-256;
- rilevamento immagini simili CLIP;
- certificato digitale;
- QR code;
- pagina pubblica di verifica;
- pagamento dimostrativo Sepolia.

### Da completare

- collegamento completo NFT;
- gestione completa degli stati NFT;
- collegamento IPFS / Pinata;
- test E2E più completi;
- rilevamento di immagini generate da AI;
- storage immagini esterno per deployment distribuito.

---

## Repository

https://github.com/jp-2902/PROJET-ERA-TER
