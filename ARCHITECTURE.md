# Architettura di MESSINA GALLERY

Questo documento mostra come è fatta l'applicazione, con diagrammi semplici. Ogni diagramma risponde a una domanda:

| Diagramma | Domanda a cui risponde |
|---|---|
| [1. Vista d'insieme](#diagramma-1---vista-dinsieme) | Quali sono le parti principali e come comunicano? |
| [2. Frontend](#diagramma-2---il-frontend) | Com'è fatta la parte che l'utente vede? |
| [3. Backend](#diagramma-3---il-backend) | Com'è fatta la parte che elabora le richieste? |
| [4. Database](#diagramma-4---il-database) | Quali dati vengono salvati e come sono collegati? |
| [5. Servizi esterni](#diagramma-5---i-servizi-esterni) | Quali servizi di altre aziende usa l'applicazione? |
| [6. Deployment Diagram UML](#diagramma-6---deployment-diagram-uml) | Su quali computer e programmi gira l'applicazione? |

Le immagini hanno una dimensione adatta alla pagina: **clicca su un'immagine per aprirla a grandezza intera**.

**Come leggere i colori:** blu = frontend, verde = backend, arancione = database, viola = servizi esterni, grigio = file su disco. Una linea **tratteggiata** indica qualcosa che accade solo una volta o che non è ancora collegato.

---

## Diagramma 1 - Vista d'insieme

<p align="center">
  <a href="images/01-vista-insieme.png">
    <img src="images/01-vista-insieme.png" alt="Diagramma 1 - Vista d'insieme" width="860">
  </a>
</p>

L'applicazione ha **tre parti principali**:

- il **frontend**: le pagine che l'utente vede nel browser (React + Vite);
- il **backend**: il programma che riceve le richieste, applica le regole e parla con il database (Node.js + Express);
- il **database**: dove sono conservati i dati (MongoDB).

A queste si aggiungono i **file su disco** (immagini e QR code) e alcuni **servizi esterni**.

**Cosa succede quando l'utente fa un'azione** (ad esempio crea un account):

1. l'utente compila un modulo nel frontend;
2. il frontend invia i dati al backend con una richiesta HTTP;
3. il backend controlla i dati, li salva nel database e prepara una risposta;
4. il frontend riceve la risposta e la mostra all'utente.

Il frontend **non parla mai direttamente con il database**: passa sempre dal backend.

---

## Diagramma 2 - Il frontend

<p align="center">
  <a href="images/02-frontend.png">
    <img src="images/02-frontend.png" alt="Diagramma 2 - Il frontend" width="800">
  </a>
</p>

Il frontend si trova nella cartella `frontend/src`. I pezzi principali:

| Elemento | Cosa fa |
|---|---|
| `App.jsx` | Elenca le rotte, cioè quale pagina mostrare per ogni indirizzo (ad esempio `/register`) |
| `pages/` | Contiene le schermate, divise per tipo di utente: pubbliche, area utente, area artista, area amministratore |
| `context/` | Conserva informazioni condivise da più pagine: `AuthContext` ricorda chi ha fatto il login, `CartContext` il carrello |
| `api.js` | Invia le richieste al backend con Axios e aggiunge il token di accesso a ogni richiesta. L'indirizzo del backend viene da `VITE_API_URL` |
| `services/blockchainService.js` | Gestisce il pagamento di prova con MetaMask |

---

## Diagramma 3 - Il backend

<p align="center">
  <a href="images/03-backend.png">
    <img src="images/03-backend.png" alt="Diagramma 3 - Il backend" width="760">
  </a>
</p>

Il backend si trova nella cartella `backend/`. Ogni richiesta segue questo percorso: entra da `server.js`, viene indirizzata alla rotta giusta, e la rotta usa gli altri elementi.

| Cartella o file | Cosa fa |
|---|---|
| `server.js` | Punto d'ingresso: avvia il server, imposta le regole di sicurezza del browser (CORS), legge i dati JSON e rende visibili i file di `/uploads` |
| `routes/` | Le API: ogni file raggruppa gli indirizzi di un tema (`auth` per account e login, `artworks` per le opere e i certificati, `orders` per gli ordini, e così via) |
| `middleware/` | Controlli eseguiti **prima** della rotta: verifica del token e del ruolo, rifiuto di immagini identiche (SHA-256) o troppo simili (CLIP) |
| `services/` | Funzioni riutilizzabili: certificati, QR code, impronta delle immagini, riconoscimento visivo, pagamento. `nft` e `ipfs` esistono ma non sono ancora collegati |
| `utils/sendEmail.js` | Invio delle e-mail |
| `models/` | Descrivono la forma dei dati salvati in MongoDB (con Mongoose) |

---

## Diagramma 4 - Il database

<p align="center">
  <a href="images/04-database.png">
    <img src="images/04-database.png" alt="Diagramma 4 - Il database" width="860">
  </a>
</p>

MongoDB organizza i dati in **collezioni**, simili alle tabelle di un database tradizionale. Il database si chiama `messina_gallery` e contiene sei collezioni.

Le **frecce** indicano un riferimento: ad esempio `artworks → users` significa che ogni opera conserva l'identificativo dell'utente che l'ha creata (campo `artist`).

| Collezione | Contenuto |
|---|---|
| `users` | Gli account: e-mail (unica), password cifrata, ruolo (`user`, `artist`, `admin`), profilo e codice artista |
| `artworks` | Le opere: titolo, prezzo, percorso dell'immagine, impronta e dati per il confronto visivo, certificato |
| `collections` | Gruppi di opere creati da un artista |
| `orders` | Gli ordini degli acquirenti, con stato dell'ordine e del pagamento |
| `loginevents` | Il registro degli accessi |
| `supportrequests` | Le richieste di supporto e le risposte |

Le immagini non sono dentro il database: sul disco c'è il file, in MongoDB solo il suo percorso.

---

## Diagramma 5 - I servizi esterni

<p align="center">
  <a href="images/05-servizi-esterni.png">
    <img src="images/05-servizi-esterni.png" alt="Diagramma 5 - I servizi esterni" width="620">
  </a>
</p>

| Servizio | A cosa serve | Variabili d'ambiente | Stato |
|---|---|---|---|
| **Gmail SMTP** | Invia le e-mail: benvenuto, accesso, reimpostazione della password, supporto | `EMAIL_USER`, `EMAIL_PASSWORD` | In uso (opzionale) |
| **Ethereum Sepolia** | Rete di **prova** della blockchain: il pagamento di demo si fa con MetaMask e il backend ne verifica la transazione | `SEPOLIA_RPC_URL`, `BLOCKCHAIN_RECEIVER_ADDRESS`, `VITE_BLOCKCHAIN_RECEIVER_ADDRESS` | In uso (opzionale) |
| **Hugging Face** | Fornisce il modello CLIP per confrontare le immagini; viene scaricato alla prima pubblicazione di un'opera | Nessuna (serve Internet) | In uso |
| **Pinata / IPFS** | Archiviazione decentralizzata dei file | `PINATA_JWT` | Previsto, non collegato |
| **Smart contract** `MessinaArtCertificate` | Certificazione NFT dell'opera | `NFT_CONTRACT_ADDRESS`, `NFT_SIGNER_PRIVATE_KEY` | Previsto, non collegato |

Le variabili sono spiegate in [ENVIRONMENT.md](ENVIRONMENT.md).

---

## Diagramma 6 - Deployment Diagram UML

<p align="center">
  <a href="images/06-deployment-diagram.png">
    <img src="images/06-deployment-diagram.png" alt="Diagramma 6 - Deployment Diagram UML" width="880">
  </a>
</p>

Il **Deployment Diagram** è un diagramma UML che mostra **dove gira ciascuna parte dell'applicazione**: su quali computer e con quali programmi. Questo diagramma descrive l'**ambiente locale di sviluppo**, cioè quello della procedura di installazione del README.

### Come si legge

| Simbolo | Nome UML | Significato |
|---|---|---|
| Riquadro colorato spesso, con `«device»` | **Nodo (dispositivo)** | Un computer o un servizio fisico: qui il computer dell'utente, il computer di sviluppo e i servizi su Internet |
| Riquadro bianco dentro un nodo, con `«execution environment»` | **Ambiente di esecuzione** | Un programma che permette ad altri di funzionare: il browser, Node.js, MongoDB |
| Rettangolo con angolo piegato, con `«artifact»` | **Artefatto** | Qualcosa che viene eseguito o salvato: il codice del frontend, il backend, il database |
| Freccia con scritta | **Collegamento di comunicazione** | Come due elementi comunicano. La scritta indica il protocollo e, dove serve, la porta |

### Cosa mostra il diagramma

Il diagramma è organizzato in due righe: **in alto** ciò che sta fuori dal nostro server (il computer dell'utente a sinistra, i servizi su Internet a destra), **in basso** il computer di sviluppo con i suoi tre ambienti. Le frecce vanno dall'alto verso il basso e viceversa, senza incrociarsi.

- **Computer dell'utente.** Nel **browser** gira il frontend React (già scaricato), insieme all'estensione **MetaMask** per il pagamento.
- **Computer di sviluppo (o server).** Tre ambienti separati: il server **Vite** (porta 5173) che consegna il frontend al browser, **Node.js** con il backend Express (porta 5001), insieme alla cartella `uploads/` e al modello CLIP, e **MongoDB** (porta 27017) con il database `messina_gallery`.
- **Servizi su Internet.** Ethereum Sepolia, Gmail e Hugging Face. Il collegamento con Hugging Face è tratteggiato perché avviene solo al primo avvio, per scaricare il modello CLIP.

### Collegamenti e protocolli

| Da → A | Protocollo | Cosa passa |
|---|---|---|
| Browser → Vite (5173) | HTTP | Il frontend viene consegnato al browser |
| Browser → Backend (5001) | HTTP + JSON | Richieste e risposte dell'applicazione, con il token di accesso |
| Backend → MongoDB (27017) | TCP, tramite Mongoose | Lettura e scrittura dei dati |
| Backend → `uploads/` | Accesso ai file del disco | Immagini e QR code |
| Browser → MetaMask | API del browser (`window.ethereum`) | Richiesta di firma del pagamento |
| MetaMask → Sepolia | HTTPS JSON-RPC | Invio della transazione di pagamento |
| Backend → Sepolia | HTTPS JSON-RPC | Verifica della transazione |
| Backend → Gmail | SMTP con TLS | Invio delle e-mail |
| Backend → Modello CLIP | Chiamata interna al programma | Analisi e confronto delle immagini |
| Backend → Hugging Face (tratteggiato) | HTTPS | Download del modello CLIP, solo al primo avvio |

### Note

- **In produzione** il server Vite verrebbe sostituito da un normale web server per file statici (ad esempio Nginx o un servizio di hosting); il resto della struttura non cambierebbe.
- Il backend salva le immagini sul **disco locale** del proprio computer: se in futuro l'applicazione girasse su più server, servirebbe un archivio condiviso di file.
- Pinata/IPFS e lo smart contract **non compaiono** nel Deployment Diagram perché non sono ancora collegati all'applicazione (vedere il diagramma 5).

---

## Glossario essenziale

| Termine | Significato semplice |
|---|---|
| **HTTP** | Il linguaggio con cui browser e server si scambiano richieste e risposte sul web |
| **JSON** | Un formato di testo per scambiare dati (coppie nome e valore) |
| **API** | L'insieme degli indirizzi con cui il backend accetta richieste dal frontend |
| **Axios** | La libreria del frontend che invia le richieste HTTP al backend |
| **Mongoose** | La libreria del backend che permette di usare MongoDB descrivendo i dati con i modelli |
| **JWT (token)** | Un "gettone" che il backend consegna dopo il login e che il frontend rimanda a ogni richiesta per dimostrare chi è l'utente |
| **SMTP** | Il protocollo usato per inviare le e-mail |
| **JSON-RPC** | Il modo in cui un programma dialoga con un nodo della blockchain |
| **Embedding (CLIP)** | Una serie di numeri che "descrive" un'immagine, usata per capire se due immagini si somigliano |
