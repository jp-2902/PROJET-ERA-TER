# MESSINA GALLERY - LOTTO 4

## Test, validazione e affidabilità del backend

## 1. Obiettivo

Il Lotto 4 verifica che le principali funzioni del backend di Messina Gallery siano affidabili e reagiscano correttamente sia alle richieste valide sia alle richieste errate.

Sono stati controllati:

- disponibilità del backend;
- login e registrazione;
- protezione delle route;
- creazione delle opere;
- certificato interno;
- certificazione NFT;
- validazione dei prezzi;
- gestione delle opere inesistenti;
- codici HTTP restituiti dal server;
- riproducibilità dei test.

---

## 2. File aggiunti

```text
backend/tests/integration/coreBusinessRoutes.integration.test.js
backend/tests/integration/artworkValidation.integration.test.js
backend/scripts/runArtworkValidationTests.js
LOTTO4_TestAffidabilita.md
```

---

## 3. Test delle route principali

Il file:

```text
backend/tests/integration/coreBusinessRoutes.integration.test.js
```

verifica 8 scenari principali.

### Scenari verificati

1. Il backend è raggiungibile.
2. Il login senza credenziali viene rifiutato.
3. Un login non valido viene rifiutato.
4. Una registrazione incompleta viene rifiutata.
5. La creazione di un'opera richiede autenticazione.
6. Il certificato interno richiede autenticazione.
7. La certificazione NFT richiede autenticazione.
8. Una route inesistente restituisce `404`.

### Risultato

```text
tests 8
pass 8
fail 0
skipped 0
```

Il primo gruppo è quindi validato completamente.

---

## 4. Login

Il login richiede:

```text
email
password
```

Se uno dei due dati manca, il server restituisce:

```text
400 Bad Request
```

Se email o password non sono validi:

```text
401 Unauthorized
```

Il messaggio resta generico:

```text
Invalid email or password.
```

Questo evita di fornire informazioni inutili su un account esistente.

---

## 5. Registrazione

La registrazione controlla la presenza dei campi obbligatori, per esempio:

```text
firstName
lastName
email
password
phone
country
city
address
```

Se mancano informazioni necessarie:

```text
400 Bad Request
```

La validazione viene quindi eseguita prima della creazione dell'utente nel database.

---

## 6. Protezione delle route delle opere

Le operazioni sensibili utilizzano:

```js
authenticateToken
```

e, per le funzioni riservate agli artisti:

```js
requireRoles("artist")
```

Questo significa che il server controlla prima l'identità dell'utente e poi il suo ruolo.

Tra le route protette:

```text
POST   /api/artworks
PUT    /api/artworks/:id
DELETE /api/artworks/:id
POST   /api/artworks/:id/certificate
POST   /api/artworks/:id/nft-certification
```

---

## 7. Test delle validazioni

Il secondo file è:

```text
backend/tests/integration/artworkValidation.integration.test.js
```

Verifica soprattutto i dati non validi e le risorse inesistenti.

Gli scenari testati sono:

1. prezzo negativo;
2. prezzo non numerico;
3. modifica di un'opera inesistente;
4. certificato interno su un'opera inesistente;
5. certificazione NFT su un'opera inesistente;
6. creazione di un'opera senza autenticazione.

---

## 8. Prezzo negativo

Esempio:

```js
{
  price: -1
}
```

Il backend converte il prezzo in numero e controlla che non sia negativo.

La logica principale è equivalente a:

```js
const numericPrice = Number(price);

if (
  Number.isNaN(numericPrice) ||
  numericPrice < 0
) {
  return res.status(400).json({
    success: false
  });
}
```

Risultato atteso:

```text
400 Bad Request
```

Il test è passato.

---

## 9. Prezzo non numerico

Esempio:

```js
{
  price: "invalid-price"
}
```

Il server rifiuta il valore perché non può essere utilizzato come prezzo valido.

Risultato:

```text
400 Bad Request
```

Il test è passato.

---

## 10. Opera inesistente

Per i test viene utilizzato un ObjectId MongoDB formalmente valido ma non associato a nessuna opera:

```text
000000000000000000000001
```

Questo permette di controllare gli errori senza modificare un'opera reale.

Le operazioni seguenti restituiscono correttamente `404`:

```text
PUT /api/artworks/:id
POST /api/artworks/:id/certificate
POST /api/artworks/:id/nft-certification
```

---

## 11. Certificato interno

La route del certificato interno verifica:

- autenticazione;
- ruolo artista;
- esistenza dell'opera;
- proprietà dell'opera;
- originalità dell'opera;
- stato del certificato.

Una opera inesistente viene rifiutata con:

```text
404 Not Found
```

Una richiesta senza autenticazione viene rifiutata con:

```text
401 Unauthorized
```

---

## 12. Certificazione NFT

Prima della certificazione NFT il backend verifica:

- autenticazione;
- ruolo artista;
- proprietà dell'opera;
- esistenza dell'opera;
- originalità;
- certificato interno valido;
- wallet dell'artista;
- stato NFT.

Una opera inesistente viene fermata prima di qualsiasi operazione blockchain.

Risultato:

```text
404 Not Found
```

---

## 13. Runner automatico

È stato aggiunto:

```text
backend/scripts/runArtworkValidationTests.js
```

Lo script:

1. carica le variabili d'ambiente;
2. si collega a MongoDB;
3. trova automaticamente una opera esistente;
4. identifica l'artista proprietario;
5. genera un JWT temporaneo;
6. esegue i test;
7. non stampa il JWT;
8. chiude la connessione MongoDB.

In questo modo non è necessario inserire manualmente password, token o account specifici nei test.

---

## 14. Risultato dei test di validazione

Comando:

```bash
node scripts/runArtworkValidationTests.js
```

Risultato:

```text
tests 7
pass 7
fail 0
skipped 0
```

Quindi:

```text
7 PASS
0 FAIL
0 SKIPPED
```

---

## 15. Test globali già eseguiti

È stato eseguito anche:

```bash
npm test
```

Risultato ottenuto prima dell'aggiunta degli ultimi test del Lotto 4:

```text
tests 24
pass 17
fail 0
skipped 7
```

Il dato importante è:

```text
fail 0
```

I 7 test `SKIP` appartengono ai test di sicurezza del Lotto 3 che, quando vengono lanciati direttamente con `npm test`, richiedono variabili di ambiente specifiche.

Non rappresentano un errore del backend.

---

## 16. Codici HTTP principali

| Codice | Significato | Esempio |
|---|---|---|
| `200` | Operazione riuscita | Backend disponibile |
| `400` | Dati non validi | Prezzo negativo |
| `401` | Autenticazione richiesta | Token assente |
| `403` | Ruolo non autorizzato | Utente non artista |
| `404` | Risorsa inesistente | Opera inesistente |
| `409` | Conflitto | Opera già certificata/protetta |
| `500` | Errore interno | Errore server |

---

## 17. Stato attuale del Lotto 4

### Test delle route principali

```text
8 PASS
0 FAIL
0 SKIPPED
```

### Test delle validazioni

```text
7 PASS
0 FAIL
0 SKIPPED
```

I due nuovi gruppi di test sono quindi validati.

---

## 18. Cosa resta da fare prima dei commit

Non risultano nuove funzionalità obbligatorie da sviluppare per il Lotto 4.

Prima di copiare e registrare i file in ERA-TER restano però alcuni controlli finali consigliati.

### 18.1 Rieseguire tutti i test dopo le ultime aggiunte

```bash
cd /Users/jeanphilippemessina/messina_gallerycc/backend
npm test
```

Questo è importante perché il precedente `npm test` è stato eseguito prima dell'aggiunta dei nuovi file del Lotto 4.

Il risultato finale deve avere:

```text
fail 0
```

Il numero totale dei test sarà maggiore di 24 perché ora esistono anche i nuovi test del Lotto 4.

### 18.2 Rieseguire il runner del Lotto 3

```bash
node scripts/runArtworkAccessSecurityTests.js
```

Risultato atteso:

```text
8 PASS
0 FAIL
0 SKIPPED
```

Questo permette di verificare che il Lotto 4 non abbia introdotto regressioni sui controlli di sicurezza del Lotto 3.

### 18.3 Rieseguire il runner del Lotto 4

```bash
node scripts/runArtworkValidationTests.js
```

Risultato atteso:

```text
7 PASS
0 FAIL
0 SKIPPED
```

### 18.4 Controllare i file modificati

```bash
cd /Users/jeanphilippemessina/messina_gallerycc
git status
```

In questa copia locale non bisogna fare commit o push.

### 18.5 Copiare tutto in ERA-TER

Dopo i controlli finali, copiare in:

```text
/Users/jeanphilippemessina/ERA-TER
```

i file del Lotto 4.

### 18.6 Fare i commit solamente in ERA-TER

Dopo la copia si potranno creare i commit Git del Lotto 4 e infine eseguire:

```bash
git push origin main
```

---

## 19. Conclusione

Il Lotto 4 ha aggiunto test automatici sulle principali route e sulle validazioni lato server di Messina Gallery.

Sono stati verificati:

- login;
- registrazione;
- autenticazione;
- protezione delle route;
- opere;
- certificato interno;
- NFT;
- prezzi non validi;
- opere inesistenti;
- gestione degli errori HTTP.

I nuovi test hanno ottenuto:

```text
8/8 PASS
7/7 PASS
```

Al momento non risultano ulteriori modifiche funzionali obbligatorie.

Prima della registrazione definitiva resta solamente da eseguire un ultimo test globale, rieseguire i runner dedicati e verificare lo stato dei file.

Se questi controlli terminano con `fail 0`, il Lotto 4 può essere considerato completato e pronto per essere copiato e registrato nel repository ERA-TER.
