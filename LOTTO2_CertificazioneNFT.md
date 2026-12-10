# MESSINA GALLERY - LOTTO 2

## Certificazione NFT delle opere su Ethereum Sepolia

## 1. Obiettivo

Il Lotto 2 riguarda l'integrazione della certificazione NFT delle opere originali di Messina Gallery.

L'obiettivo è associare un'opera già autenticata internamente da Messina Gallery a un NFT registrato sulla rete di test Ethereum Sepolia.

La certificazione NFT completa il certificato digitale interno senza sostituirlo.

Il certificato Messina Gallery permette di identificare e verificare l'opera all'interno della piattaforma, mentre la certificazione NFT aggiunge una registrazione verificabile sulla blockchain.

---

## 2. Condizioni per la certificazione NFT

La certificazione NFT può essere richiesta solamente se:

- l'utente è autenticato come artista;
- l'opera appartiene all'artista autenticato;
- l'opera è originale;
- l'opera possiede già un certificato interno Messina Gallery valido;
- viene indicato un indirizzo Ethereum valido;
- l'opera non è già certificata come NFT.

Questi controlli vengono eseguiti dal backend prima dell'avvio della certificazione.

---

## 3. Avvio della certificazione dall'interfaccia artista

La certificazione NFT è stata integrata direttamente nell'area `Artist Studio`.

Per un'opera originale già autenticata, l'artista visualizza una sezione dedicata:

```text
ETHEREUM SEPOLIA

NFT Certification

NOT REQUESTED

Ethereum wallet
[ 0x........................ ]

[ Certify as NFT ]
L'artista inserisce l'indirizzo Ethereum Sepolia destinato a ricevere il certificato NFT e avvia l'operazione tramite il pulsante `Certify as NFT`.

Il frontend invia quindi la richiesta al backend tramite:

```text
POST /api/artworks/:id/nft-certification
```

Il corpo della richiesta contiene esclusivamente l'indirizzo pubblico del wallet:

```json
{
  "artistWallet": "0x..."
}
```

Nessuna chiave privata viene inserita o trasmessa dal frontend.

---

## 4. Elaborazione lato backend

Il backend verifica:

- autenticazione dell'utente;
- ruolo `artist`;
- proprietà dell'opera;
- originalità dell'opera;
- validità del certificato interno;
- presenza del wallet Ethereum;
- stato corrente della certificazione NFT.

Lo stato della certificazione può assumere i seguenti valori:

```text
Not requested
Pending
Certified
Failed
```

Se tutti i controlli vengono superati, viene avviata la procedura di certificazione.

---

## 5. Metadati e IPFS

Prima della registrazione sulla blockchain vengono preparati i metadati associati all'opera.

L'immagine e i metadati necessari alla certificazione vengono gestiti tramite IPFS e Pinata.

Il backend conserva i riferimenti IPFS insieme alle informazioni relative alla certificazione NFT.

In questo modo il token può essere associato a metadati esterni tramite un URI dedicato.

---

## 6. Registrazione su Ethereum Sepolia

La certificazione viene effettuata tramite lo smart contract:

```text
MessinaArtCertificate
```

distribuito sulla rete:

```text
Ethereum Sepolia
```

Sepolia viene utilizzata come rete di test e non richiede l'utilizzo di fondi Ethereum reali.

Il backend invia la transazione allo smart contract e attende la conferma della blockchain.

Se la transazione viene confermata correttamente, lo stato della certificazione diventa:

```text
Certified
```

---

## 7. Informazioni registrate

Dopo una certificazione riuscita vengono memorizzate informazioni come:

- stato della certificazione;
- Token ID;
- hash della transazione;
- indirizzo dello smart contract;
- blockchain utilizzata;
- rete utilizzata;
- Chain ID;
- numero del blocco;
- URI dei metadati;
- riferimenti IPFS;
- wallet proprietario;
- data della certificazione;
- collegamento pubblico a Etherscan.

Questi dati permettono di collegare l'opera registrata in Messina Gallery alla relativa certificazione blockchain.

---

## 8. Visualizzazione nell'Artist Studio

Dopo una certificazione riuscita, l'artista visualizza direttamente nell'area personale:

```text
ETHEREUM SEPOLIA

NFT Certification

CERTIFIED

TOKEN ID

...

TRANSACTION

0x...

View on Etherscan
```

Il collegamento `View on Etherscan` permette di consultare direttamente la transazione registrata sulla rete Sepolia.

---

## 9. Visualizzazione pubblica

La certificazione NFT viene mostrata anche nella pagina pubblica dell'artista.

Per un'opera NFT certificata vengono visualizzate le informazioni essenziali:

```text
ETHEREUM SEPOLIA

NFT CERTIFICATION

CERTIFIED

TOKEN ID

...

View on Etherscan
```

Un visitatore può quindi verificare sia:

- il certificato interno Messina Gallery;
- la certificazione NFT registrata sulla blockchain.

La pagina pubblica mantiene una visualizzazione semplice, mentre Etherscan permette di consultare i dettagli tecnici della transazione.

---

## 10. Verifica funzionale reale

La procedura completa è stata verificata con successo utilizzando un'opera originale già autenticata da Messina Gallery.

Il test ha verificato l'intero percorso:

```text
Artist Studio
        ↓
Inserimento wallet Ethereum
        ↓
Richiesta di certificazione NFT
        ↓
Backend Messina Gallery
        ↓
Metadati / IPFS
        ↓
Smart contract
        ↓
Ethereum Sepolia
        ↓
Transazione confermata
        ↓
Token ID assegnato
        ↓
Visualizzazione in Artist Studio
        ↓
Visualizzazione pubblica
        ↓
Verifica su Etherscan
```

La transazione di prova è stata confermata correttamente sulla rete Ethereum Sepolia.

La blockchain ha registrato il mint di un token ERC-721 appartenente alla collezione Messina Art Certificate.

Il test ha inoltre confermato che:

- la transazione viene registrata correttamente;
- il Token ID viene recuperato;
- i dati NFT vengono salvati nell'opera;
- lo stato passa a `Certified`;
- il collegamento Etherscan viene generato;
- l'Artist Studio mostra il risultato;
- la pagina pubblica dell'artista mostra la certificazione.

---

## 11. Sicurezza

Le informazioni sensibili utilizzate dalla certificazione blockchain non vengono inserite nel codice frontend.

In particolare non vengono pubblicati:

- chiavi private;
- JWT;
- credenziali Pinata;
- credenziali dei servizi esterni.

Le configurazioni sensibili rimangono nelle variabili d'ambiente del backend e i file `.env` non vengono registrati nel repository Git.

Nel frontend viene utilizzato esclusivamente l'indirizzo pubblico del wallet Ethereum.

---

## 12. Risultato finale del Lotto 2

Il Lotto 2 permette quindi di:

- autenticare prima un'opera tramite il certificato interno Messina Gallery;
- richiedere la certificazione NFT dall'Artist Studio;
- associare un wallet Ethereum all'opera;
- creare i metadati necessari;
- utilizzare IPFS;
- registrare la certificazione tramite smart contract;
- effettuare il mint sulla rete Ethereum Sepolia;
- salvare Token ID e transazione;
- verificare pubblicamente la transazione tramite Etherscan;
- visualizzare la certificazione NFT nell'area artista;
- visualizzare la certificazione NFT nella pagina pubblica dell'artista.

La certificazione NFT risulta quindi integrata nel flusso applicativo di Messina Gallery e verificata attraverso una transazione reale sulla rete di test Ethereum Sepolia.
