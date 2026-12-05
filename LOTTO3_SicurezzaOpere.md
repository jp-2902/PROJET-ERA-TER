# MESSINA GALLERY - LOTTO 3

## Validazione della sicurezza delle operazioni sulle opere

### 1. Obiettivo
Il Lotto 3 rafforza la sicurezza delle operazioni sensibili sulle opere. Gli obiettivi sono: verificare autenticazione e ruolo, impedire a un artista di agire sulle opere di un altro, proteggere le opere certificate e documentare test riproducibili.

### 2. Autenticazione
Le route sensibili usano:

```js
authenticateToken
```

Se il token manca o non è valido, il server restituisce `401 Unauthorized`.

### 3. Controllo del ruolo
Le operazioni riservate agli artisti usano:

```js
requireRoles("artist")
```

Un utente autenticato con ruolo diverso da `artist` riceve `403 Forbidden`.

### 4. Controllo della proprietà
Il server verifica che l'opera appartenga all'artista connesso:

```js
const artwork =
  await Artwork.findOne({
    _id: req.params.id,
    artist: req.userId,
  });

if (!artwork) {
  return res
    .status(404)
    .json({
      success: false,
      message:
        "Artwork not found or you are not its owner.",
    });
}
```

Questo controllo è usato nelle operazioni sensibili: modifica, eliminazione, certificato interno e certificazione NFT.

### 5. Route protette
```text
PUT    /api/artworks/:id
DELETE /api/artworks/:id
POST   /api/artworks/:id/certificate
POST   /api/artworks/:id/nft-certification
```

### 6. Certificato interno
Solo il proprietario può autenticare un'opera. Inoltre l'opera deve essere originale:

```js
if (!artwork.isOriginal) {
  return res
    .status(400)
    .json({
      success: false,
      message:
        "Only original artworks can be authenticated.",
    });
}
```

Durante il processo:

```js
artwork.certificate.status = "Pending";
```

e, se la certificazione riesce:

```js
artwork.certificate.authenticated = true;
artwork.certificate.status = "Authenticated";
```

### 7. Certificazione NFT
La certificazione NFT richiede prima un certificato interno valido:

```js
if (
  !isArtworkCertified(
    artwork
  )
) {
  return res
    .status(409)
    .json({
      success: false,
      message:
        "The artwork must have a valid internal certificate before NFT certification.",
    });
}
```

Flusso generale:

```text
Opera originale
      ↓
Certificato interno
      ↓
Authenticated
      ↓
NFT Pending
      ↓
NFT Certified
```

Gli stati NFT principali sono: `Not requested`, `Pending`, `Certified`, `Failed`.

### 8. Protezione delle opere certificate
Il certificato interno è considerato valido quando:

```js
const isArtworkCertified = (
  artwork
) =>
  artwork?.certificate
    ?.authenticated === true &&
  artwork?.certificate
    ?.status ===
    "Authenticated";
```

Nel Lotto 3 è stata aggiunta anche la protezione NFT:

```js
const isArtworkNFTProtected = (
  artwork
) =>
  artwork?.nftCertification
    ?.status === "Pending" ||
  artwork?.nftCertification
    ?.status === "Certified";
```

Protezione globale:

```js
const isArtworkProtected = (
  artwork
) =>
  isArtworkCertified(
    artwork
  ) ||
  isArtworkNFTProtected(
    artwork
  );
```

Quindi una opera è protetta se possiede un certificato interno valido oppure se il NFT è `Pending` o `Certified`.

### 9. Protezione delle modifiche
Quando l'opera è protetta, le informazioni principali non possono essere modificate. I campi protetti comprendono:

```js
const protectedFields = [
  "title",
  "description",
  "story",
  "inspiration",
  "category",
  "year",
  "dimensions",
  "country",
  "isOriginal",
];
```

Anche l'immagine viene protetta.

### 10. Protezione contro l'eliminazione
Una opera protetta non può essere eliminata:

```js
if (
  isArtworkProtected(
    artwork
  )
) {
  return res
    .status(409)
    .json({
      success: false,
      message:
        "A certified artwork cannot be deleted.",
    });
}
```

### 11. Controlli lato server
```text
Richiesta utente
      ↓
Autenticazione JWT
      ↓
Controllo ruolo
      ↓
Controllo proprietario
      ↓
Controllo dati
      ↓
Controllo certificazione
      ↓
Operazione autorizzata
```

### 12. Codici HTTP principali
| Codice | Significato | Caso |
|---|---|---|
| `400` | Richiesta non valida | dati errati |
| `401` | Non autenticato | token mancante/non valido |
| `403` | Non autorizzato | ruolo errato |
| `404` | Risorsa non accessibile | opera di un altro artista |
| `409` | Conflitto | opera protetta/certificata |
| `500` | Errore server | errore interno |
| `502` | Errore servizio esterno | certificazione NFT fallita |

### 13. Test di sicurezza
File di test:

```text
backend/tests/integration/artworkAccessSecurity.integration.test.js
```

Script di esecuzione:

```text
backend/scripts/runArtworkAccessSecurityTests.js
```

I test selezionano automaticamente un artista proprietario, un altro artista, un utente normale e una opera esistente. Nessun account specifico è scritto nel codice.

Esempio di selezione di un artista differente:

```js
const otherArtist =
  artists.find(
    (artist) =>
      artist._id.toString() !==
      ownerArtist._id.toString()
  );
```

### 14. Scenari verificati
1. Il proprietario modifica la propria opera: `PASS`
2. Un altro artista tenta di modificare l'opera: `PASS`
3. Un altro artista tenta di eliminare l'opera: `PASS`
4. Un altro artista tenta di creare il certificato interno: `PASS`
5. Un altro artista tenta di avviare la certificazione NFT: `PASS`
6. Una richiesta viene inviata senza autenticazione: `PASS`
7. Un utente con ruolo `user` tenta una operazione artista: `PASS`
8. La configurazione automatica dei test è valida: `PASS`

### 15. Risultato globale
Comando:

```bash
node scripts/runArtworkAccessSecurityTests.js
```

Risultato:

```text
tests: 8
pass: 8
fail: 0
cancelled: 0
skipped: 0
```

### 16. File tecnici principali
```text
backend/routes/artworkRoutes.js
backend/tests/integration/artworkAccessSecurity.integration.test.js
backend/scripts/runArtworkAccessSecurityTests.js
backend/docs/LOT3_SECURITY_VALIDATION.md
```

### 17. Conclusione
Il Lotto 3 rafforza la sicurezza delle operazioni principali sulle opere di Messina Gallery. Il sistema verifica autenticazione, ruolo, proprietà dell'opera e stato delle certificazioni. Un artista non può modificare, eliminare o certificare una opera appartenente a un altro artista.

Le opere con certificato interno valido o con NFT `Pending`/`Certified` sono protette contro le modifiche sensibili e l'eliminazione.

Risultato finale:

```text
8 PASS
0 FAIL
0 SKIPPED
```

Il Lotto 3 può quindi essere considerato completato e validato per le principali operazioni di sicurezza sulle opere.
