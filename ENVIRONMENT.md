# Variabili d'ambiente richieste

Questo documento elenca tutte le variabili d'ambiente di MESSINA GALLERY: a cosa servono, quali sono davvero necessarie, cosa succede se mancano e come ottenere i valori. **Nessun valore segreto è pubblicato**: nel repository esistono solo i file `.env.example`.

## 1. Come funzionano

Le variabili si trovano in file `.env`, uno per ciascuna parte del progetto:

| File | Letto da | Si crea con |
|---|---|---|
| `backend/.env` | Backend Express, all'avvio | `cp backend/.env.example backend/.env` |
| `frontend/.env` | Vite, all'avvio del server di sviluppo | `cp frontend/.env.example frontend/.env` |
| `backend/blockchain/.env` | Hardhat, solo per distribuire lo smart contract | `cp backend/blockchain/.env.example backend/blockchain/.env` |

Regole da ricordare:

- I file `.env` sono ignorati da Git; i `.env.example` sono versionati e contengono solo i nomi, mai i valori segreti.
- Le variabili sono lette **una sola volta, all'avvio**: dopo ogni modifica bisogna fermare e riavviare backend e frontend.
- Le variabili del frontend che iniziano con `VITE_` vengono **incorporate nel codice inviato al browser**: sono pubbliche. Non vi si deve mai inserire un segreto.

## 2. Riepilogo: cosa serve davvero

| Livello | Variabili | Per cosa |
|---|---|---|
| **Indispensabili** | `JWT_SECRET` (backend), `VITE_API_URL` (frontend) | Senza queste l'applicazione non funziona: nessun valore predefinito |
| **Consigliate (scritte esplicitamente)** | `MONGO_URI`, `PORT`, `FRONTEND_URL` | Hanno un valore predefinito nel codice, ma conviene dichiararle per evitare ambiguità |
| **Per funzionalità opzionali** | `EMAIL_USER`, `EMAIL_PASSWORD`, `SUPPORT_EMAIL`, `SEPOLIA_RPC_URL`, `BLOCKCHAIN_RECEIVER_ADDRESS`, `VITE_BLOCKCHAIN_RECEIVER_ADDRESS`, `PUBLIC_SITE_URL` | E-mail e pagamento dimostrativo su Sepolia |
| **Non ancora collegate** | `NFT_CONTRACT_ADDRESS`, `NFT_SIGNER_PRIVATE_KEY`, `PINATA_JWT`, `DEPLOYER_PRIVATE_KEY` | Certificazione NFT e IPFS: il codice esiste ma nessuna rotta lo usa |
| **Solo test** | `TEST_API_URL` | Test di integrazione |

## 3. Backend (`backend/.env`)

| Variabile | Livello | Valore predefinito | Se manca | Sensibile |
|---|---|---|---|---|
| `PORT` | Consigliata | `5001` | Il server usa 5001 | No |
| `FRONTEND_URL` | Consigliata | `http://localhost:5173` | CORS accetta solo l'indirizzo predefinito; i link nelle e-mail e nei certificati usano quello | No |
| `MONGO_URI` | Consigliata | `mongodb://127.0.0.1:27017/messina_gallery` | Il backend si collega al MongoDB locale | Sì, se contiene credenziali (Atlas) |
| `JWT_SECRET` | **Indispensabile** | nessuno | Il login e tutte le rotte protette generano l'errore `JWT_SECRET is missing` | **Sì** |
| `EMAIL_USER` | Opzionale | nessuno | Nessuna e-mail inviata (benvenuto, accesso, reimpostazione password); la registrazione funziona comunque | No |
| `EMAIL_PASSWORD` | Opzionale | nessuno | Come sopra | **Sì** |
| `SUPPORT_EMAIL` | Opzionale | valore di `EMAIL_USER` | Le notifiche di supporto vanno a `EMAIL_USER`; se mancano entrambe, la richiesta è salvata ma l'e-mail non parte | No |
| `PUBLIC_SITE_URL` | Opzionale | valore di `FRONTEND_URL`, poi `http://localhost:5173` | L'URL di verifica dei certificati punta all'indirizzo del frontend | No |
| `SEPOLIA_RPC_URL` | Opzionale | nessuno | La verifica del pagamento su Sepolia fallisce (`SEPOLIA_RPC_URL is missing`) | Sì (contiene la chiave API) |
| `BLOCKCHAIN_RECEIVER_ADDRESS` | Opzionale | nessuno | Il pagamento è rifiutato con `Blockchain receiver address is not configured` (errore 500) | No (indirizzo pubblico) |
| `NFT_CONTRACT_ADDRESS` | Non collegata | nessuno | Nessun effetto oggi (il servizio NFT non è richiamato) | No |
| `NFT_SIGNER_PRIVATE_KEY` | Non collegata | nessuno | Nessun effetto oggi | **Molto sensibile** |
| `PINATA_JWT` | Non collegata | nessuno | Nessun effetto oggi (IPFS non è richiamato) | **Sì** |
| `TEST_API_URL` | Solo test | nessuno | I test di integrazione non sanno quale API contattare | No |

## 4. Frontend (`frontend/.env`)

| Variabile | Livello | Se manca | Note |
|---|---|---|---|
| `VITE_API_URL` | **Indispensabile** | Il frontend si ferma all'avvio con un errore (`src/api.js`) | Indirizzo del backend, ad esempio `http://localhost:5001`. Deve coincidere con `PORT` del backend |
| `VITE_BLOCKCHAIN_RECEIVER_ADDRESS` | Opzionale | Il pagamento con MetaMask si interrompe prima della firma: `Blockchain receiver address is not configured` (`PaymentPage.jsx`) | Deve essere **identica** a `BLOCKCHAIN_RECEIVER_ADDRESS` del backend: il frontend invia il pagamento a questo indirizzo e il backend verifica la transazione contro il proprio |

## 5. Blockchain (`backend/blockchain/.env`)

Necessario solo per distribuire lo smart contract `MessinaArtCertificate` su Sepolia.

| Variabile | Livello | Sensibile | Note |
|---|---|---|---|
| `SEPOLIA_RPC_URL` | Per il deploy | Sì | Stesso tipo di valore di quella del backend |
| `DEPLOYER_PRIVATE_KEY` | Per il deploy | **Molto sensibile** | Chiave privata del wallet che paga il deploy |

Attenzione: esistono due file `hardhat.config.js` (`backend/` e `backend/blockchain/`) che leggono entrambi queste variabili. Il `.env` usato dipende dalla cartella da cui si lancia Hardhat: conviene mantenerne uno solo.

## 6. Come ottenere i valori

**`JWT_SECRET`**: una stringa casuale lunga, generata in locale.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**`EMAIL_USER` e `EMAIL_PASSWORD`** (Gmail): l'account Google deve avere la verifica in due passaggi attiva. Poi: Account Google → Sicurezza → Password per le app → crea una password per "Mail". Si inserisce quella di 16 caratteri, **non** la password dell'account.

**`SEPOLIA_RPC_URL`**: creare un account gratuito su un fornitore di nodi (il codice cita Alchemy; Infura è equivalente), creare un'app sulla rete **Ethereum Sepolia** e copiare l'indirizzo HTTPS, simile a `https://eth-sepolia.g.alchemy.com/v2/<CHIAVE>`.

**`BLOCKCHAIN_RECEIVER_ADDRESS` e `VITE_BLOCKCHAIN_RECEIVER_ADDRESS`**: l'indirizzo pubblico (inizia con `0x`) di un wallet MetaMask che riceve i pagamenti. Usare lo stesso valore in entrambe. Per provare il pagamento serve un altro wallet con ETH di test, ottenibili da un faucet Sepolia.

**`NFT_CONTRACT_ADDRESS`**: l'indirizzo restituito al termine del deploy dello smart contract.

**`NFT_SIGNER_PRIVATE_KEY` e `DEPLOYER_PRIVATE_KEY`**: chiave privata di un wallet **creato apposta per i test**, che non contiene fondi reali. In MetaMask: menu dell'account → Dettagli account → Mostra chiave privata.

**`PINATA_JWT`**: dashboard Pinata → API Keys → nuova chiave → copiare il JWT.

## 7. Verifica

Dopo aver compilato i file `.env`, controllare che siano ignorati da Git e che nessuno sia stato versionato:

```bash
git check-ignore -v backend/.env frontend/.env backend/blockchain/.env
git ls-files | grep -E "(^|/)\.env$"
```

Il primo comando deve elencare i tre file; il secondo non deve stampare **nulla**.

Prova funzionale: backend avviato, `http://localhost:5001/api/health` deve rispondere; il frontend deve aprirsi su `http://localhost:5173` e il login deve funzionare (conferma che `JWT_SECRET` e `MONGO_URI` sono corretti).

## 8. Sicurezza

- Non pubblicare mai chiavi private, password, token o chiavi API, nemmeno in un commit poi cancellato: **la cronologia di Git li conserva**. Se un segreto è stato pubblicato anche una sola volta, va considerato compromesso e **sostituito** (rigenerare la chiave o la password), non solo rimosso dal file.
- Per i wallet usare solo account di test, senza fondi reali.
- `NFT_SIGNER_PRIVATE_KEY` e `DEPLOYER_PRIVATE_KEY` non servono finché la certificazione NFT non è completata: lasciarle vuote.
- Nel frontend non inserire mai segreti: tutto ciò che inizia con `VITE_` è visibile nel browser.

## Appendice: file `.env.example` completi

Questi tre file sostituiscono quelli attuali. Aggiungono le quattro variabili che il codice legge ma che finora non comparivano in nessun esempio: `BLOCKCHAIN_RECEIVER_ADDRESS`, `PUBLIC_SITE_URL`, `SUPPORT_EMAIL` (backend) e `VITE_BLOCKCHAIN_RECEIVER_ADDRESS` (frontend).

### `backend/.env.example`

```env
# =========================================================
# MESSINA GALLERY - BACKEND ENVIRONMENT VARIABLES
# =========================================================

# --- Server ---
PORT=5001
FRONTEND_URL=http://localhost:5173
# Public URL used in certificate verification links (default: FRONTEND_URL)
PUBLIC_SITE_URL=

# --- Database ---
MONGO_URI=mongodb://127.0.0.1:27017/messina_gallery

# --- Authentication (REQUIRED) ---
# Generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=

# --- Email service (Gmail app password) ---
EMAIL_USER=
EMAIL_PASSWORD=
# Recipient of support notifications (default: EMAIL_USER)
SUPPORT_EMAIL=

# --- Ethereum Sepolia (demo payment) ---
SEPOLIA_RPC_URL=
# Wallet address that receives the payment (must match VITE_BLOCKCHAIN_RECEIVER_ADDRESS)
BLOCKCHAIN_RECEIVER_ADDRESS=

# --- NFT certification (not wired yet) ---
NFT_CONTRACT_ADDRESS=
NFT_SIGNER_PRIVATE_KEY=

# --- IPFS / Pinata (not wired yet) ---
PINATA_JWT=

# --- Tests ---
TEST_API_URL=http://localhost:5001
```

### `frontend/.env.example`

```env
# =========================================================
# MESSINA GALLERY - FRONTEND ENVIRONMENT VARIABLES
# NOTE: every VITE_ variable is PUBLIC (embedded in the browser bundle)
# =========================================================

# Backend API address (REQUIRED)
VITE_API_URL=http://localhost:5001

# Wallet address receiving the demo payment (must match BLOCKCHAIN_RECEIVER_ADDRESS in backend/.env)
VITE_BLOCKCHAIN_RECEIVER_ADDRESS=
```

### `backend/blockchain/.env.example`

```env
# =========================================================
# MESSINA GALLERY - BLOCKCHAIN ENVIRONMENT VARIABLES
# =========================================================

# Ethereum Sepolia RPC endpoint
SEPOLIA_RPC_URL=

# Private key of a TEST-ONLY wallet used to deploy the smart contract
DEPLOYER_PRIVATE_KEY=
```
