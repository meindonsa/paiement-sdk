# Référence API PVit (MyPVit)

> Référence destinée au développement du SDK `payiment-sdk` (Angular, Vue, React, Node.js).
> Source : documentation officielle PVit / BakoAI — <https://docs.mypvit.pro> — et spécification OpenAPI exposée par cette documentation.
> Consultation : 27/11/2026.

## Sommaire

- [1. Vue d'ensemble](#1-vue-densemble)
- [2. Identifiants et prérequis](#2-identifiants-et-prérequis)
- [3. Authentification](#3-authentification)
- [4. Conventions et statuts](#4-conventions-et-statuts)
- [5. Résumé des endpoints](#5-résumé-des-endpoints)
- [6. Référence détaillée des endpoints](#6-référence-détaillée-des-endpoints)
  - [6.1 Renouveler la clé secrète](#61-renouveler-la-clé-secrète)
  - [6.2 Initier un paiement](#62-initier-un-paiement)
  - [6.3 Initier un remboursement](#63-initier-un-remboursement)
  - [6.4 Paiement fractionné](#64-paiement-fractionné)
  - [6.5 Générer un lien de paiement](#65-générer-un-lien-de-paiement)
  - [6.6 Vérifier le statut d'une transaction](#66-vérifier-le-statut-dune-transaction)
  - [6.7 Obtenir les frais](#67-obtenir-les-frais)
  - [6.8 Consulter le solde](#68-consulter-le-solde)
  - [6.9 Vérification KYC](#69-vérification-kyc)
  - [6.10 Lister les pays](#610-lister-les-pays)
  - [6.11 Lister les opérateurs](#611-lister-les-opérateurs)
  - [6.12 Générer un QR code](#612-générer-un-qr-code)
  - [6.13 Reporting](#613-reporting)
- [7. Webhooks](#7-webhooks)
  - [7.1 Webhook de statut de transaction](#71-webhook-de-statut-de-transaction)
  - [7.2 Webhook de reporting](#72-webhook-de-reporting)
- [8. Erreurs](#8-erreurs)
- [9. Énumérations et codes opérateurs](#9-énumérations-et-codes-opérateurs)
- [10. Règles d'intégration et production](#10-règles-dintégration-et-production)
- [11. Implications pour le SDK](#11-implications-pour-le-sdk)

---

## 1. Vue d'ensemble

| Élément | Valeur |
|---|---|
| Serveur | `https://api.mypvit.pro` |
| Préfixe API v2 | `/v2` |
| Format | JSON (les endpoints acceptent aussi XML pour certains) |
| Devise | XAF (FCFA) |
| Encodage | UTF-8 |
| Authentification | En-tête `X-Secret` |
| Environnements | Sandbox et Production, via des comptes d'opération distincts |

La documentation ne fournit pas de base URL distincte pour le Sandbox : le Sandbox utilise la même API avec un **compte d'opération TEST** (`ACC_...`). Les règles de simulation sont décrites dans le [guide d'intégration](https://docs.mypvit.pro/fr/intro/integration-guide) :

- montant **strictement inférieur à 1 000 XAF** : simulation de succès ;
- montant **strictement supérieur à 1 000 XAF** : simulation d'échec.

> **Sécurité** : la clé `X-Secret` et le mot de passe de rotation doivent rester **exclusivement côté serveur**. La documentation interdit explicitement de les exposer dans une application React, Vue ou mobile. Un SDK navigateur doit donc passer par un backend ou un proxy serveur.

---

## 2. Identifiants et prérequis

| Identifiant | Rôle | Où le trouver |
|---|---|---|
| `code_url_*` | Code URL propre à chaque API (paiement, statut, lien, frais, etc.) | Espace marchand → APIs |
| `merchant_operation_account_code` | Compte d'opération (`ACC_...`) lié à un groupe d'opérateurs | Espace marchand → Comptes |
| `X-Secret` | Clé secrète associée au compte d'opération | API Renew Secret |
| `callback_url_code` | Code de l'URL publique de callback | Espace marchand → Urls |
| `success_redirection_url_code` | Code de l'URL de redirection après succès | Espace marchand → Urls |
| `failed_redirection_url_code` | Code de l'URL de redirection après échec | Espace marchand → Urls |
| Mot de passe API Secret | Mot de passe utilisé pour renouveler `X-Secret` | Espace marchand → APIs |

Codes URL utilisés dans cette référence :

| Placeholder | API |
|---|---|
| `{code_url_secret}` | Renouvellement de la clé secrète |
| `{code_url_payment}` | Paiement, remboursement, paiement fractionné |
| `{code_url_link}` | Lien de paiement |
| `{code_url_status}` | Statut de transaction |
| `{code_url_fees}` | Calcul des frais |
| `{code_url_balance}` | Solde du compte |
| `{code_url_kyc}` | Vérification KYC |
| `{code_url_countries}` | Liste des pays |
| `{code_url_operators}` | Liste des opérateurs |
| `{code_url_qrcode}` | Génération de QR code |
| `{code_url_report}` | Reporting |

Les URLs `localhost` et `127.0.0.1` sont refusées pour les callbacks.

---

## 3. Authentification

### Renouveler la clé secrète

`POST /v2/{code_url_secret}/renew-secret`

La clé secrète a une durée de vie de **3 600 secondes** (1 heure). Le SDK doit mettre en place un renouvellement automatique avant expiration.

**En-têtes**

| En-tête | Valeur |
|---|---|
| `Content-Type` | `application/x-www-form-urlencoded` |

**Paramètres**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `operationAccountCode` | string | oui | Code du compte d'opération (`ACC_...`) |
| `password` | string | oui | Mot de passe défini dans l'espace marchand |

La documentation officielle envoie ces paramètres dans le corps `application/x-www-form-urlencoded`. La spécification OpenAPI les déclare en query string ; le SDK peut envoyer le corps form-urlencoded, qui est la forme utilisée dans les exemples officiels.

**Exemple de requête**

```http
POST https://api.mypvit.pro/v2/{{code_url_secret}}/renew-secret
Content-Type: application/x-www-form-urlencoded

operationAccountCode=ACC_1XXXXXXXX&password={{your_api_secret_password}}
```

**Réponse 200**

```json
{
  "operation_account_code": "ACC_1XXXXXXXX",
  "secret": "sk_live_87e1f459-0502-41a6-8c44-d2ae79385775",
  "expires_in": 3600
}
```

**Champs de réponse**

| Champ | Type | Description |
|---|---|---|
| `operation_account_code` | string | Compte d'opération associé |
| `secret` | string | Nouvelle clé à envoyer dans `X-Secret` |
| `expires_in` | integer | Durée de validité en secondes |

**Ensuite**, toutes les requêtes authentifiées utilisent :

```http
X-Secret: sk_live_87e1f459-0502-41a6-8c44-d2ae79385775
```

> La documentation mentionne également un « Token d'accès (Bearer) » dans certains prérequis, mais tous les endpoints et exemples de la référence API utilisent `X-Secret`. Le SDK doit se baser sur `X-Secret`.

---

## 4. Conventions et statuts

### Montants

- Montant en **XAF**, type `number` (double).
- Limites commerciales Mobile Money indiquées par PVit : **150 XAF minimum**, **500 000 XAF maximum**.
- Les frais peuvent être à la charge du client ou du marchand (`owner_charge`).

### Référence de transaction

- `reference` : chaîne alphanumérique unique, **20 caractères maximum**.
- Elle garantit l'idempotence : une même référence ne doit pas être réutilisée pour deux transactions distinctes.
- Erreur associée : `5000 TRANSACTION_REFERENCE_ALREADY_EXISTS`.

### Statuts de transaction

| Statut | Signification |
|---|---|
| `PENDING` | Transaction créée, en attente de confirmation de l'opérateur |
| `SUCCESS` | Transaction confirmée |
| `FAILED` | Transaction échouée |
| `AMBIGUOUS` | Statut incertain, à vérifier ultérieurement |

> Ne jamais considérer une transaction comme payée sur la base d'une réponse `PENDING`. Le statut final arrive par webhook, ou doit être récupéré via l'API de statut.

### Types d'opération

| Valeur | Utilisation |
|---|---|
| `PAYMENT` | Encaissement |
| `GIVE_CHANGE` | Remboursement / rendu de monnaie |

### Charge des frais

| Valeur | Signification |
|---|---|
| `CUSTOMER` | Frais à la charge du client |
| `MERCHANT` | Frais à la charge du marchand |

### Services

| Valeur | Contexte |
|---|---|
| `RESTFUL` | Paiement serveur-à-serveur (`/rest`) |
| `WEB` | Lien de paiement web |
| `VISA_MASTERCARD` | Lien de paiement carte bancaire |
| `RESTLINK` | Lien sans redirection web, confirmation directement sur le téléphone |

---

## 5. Résumé des endpoints

| Méthode | Chemin | Auth | Description |
|---|---|---|---|
| `POST` | `/v2/{code_url_secret}/renew-secret` | Mot de passe | Renouveler la clé secrète |
| `POST` | `/v2/{code_url_payment}/rest` | `X-Secret` | Initier un paiement, un remboursement ou un paiement fractionné |
| `POST` | `/{code_url_link}/link` | `X-Secret` | Générer un lien de paiement |
| `GET` | `/{code_url_status}/status` | `X-Secret` | Vérifier le statut d'une transaction |
| `GET` | `/v2/{code_url_fees}/get-fees` | `X-Secret` | Calculer les frais |
| `GET` | `/{code_url_balance}/balance` | `X-Secret` | Consulter le solde |
| `GET` | `/v2/{code_url_kyc}/kyc` | — | Vérification KYC |
| `GET` | `/v2/{code_url_countries}/get-countries` | — | Lister les pays |
| `GET` | `/v2/{code_url_operators}/get-operators` | — | Lister les opérateurs d'un pays |
| `GET` | `/v2/{code_url_qrcode}/generate-qr-code` | `X-Secret` | Générer un QR code |
| `POST` | `/v2/{code_url_report}/reports` | `X-Secret` | Demander un export |
| `GET` | `/v2/{code_url_report}/reports/{jobId}` | `X-Secret` | Suivre un export |
| `GET` | `/v2/{code_url_report}/reports/{jobId}/download` | `X-Secret` | Télécharger un export |

> **Versions** : la documentation actuelle utilise `/v2` pour l'authentification, les paiements, les frais, le KYC, les pays, les opérateurs, le QR code et le reporting. Les endpoints `link`, `status` et `balance` sont affichés **sans** préfixe `/v2`. L'OpenAPI contient aussi des variantes `/v2/{code_url}/link`, `/v2/{code_url}/balance`, etc. Le SDK doit rendre le préfixe configurable et privilégier les chemins documentés ci-dessous.

---

## 6. Référence détaillée des endpoints

### 6.1 Renouveler la clé secrète

Voir [3. Authentification](#3-authentification).

---

### 6.2 Initier un paiement

`POST /v2/{code_url_payment}/rest`

Encaisse un paiement Mobile Money. La transaction est créée avec le statut `PENDING` ; le statut final est notifié par webhook.

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `X-Secret` | oui | Clé secrète du compte d'opération |
| `Content-Type` | oui | `application/json` |
| `Accept` | non | `application/json` |
| `X-Callback-MediaType` | non | `application/json` (défaut) ou `application/xml` |

**Corps de la requête**

| Champ | Type | Obligatoire | Contraintes | Description |
|---|---|---|---|---|
| `agent` | string | non | max 15 | Agent associé à la transaction |
| `amount` | number | oui | > 0 | Montant en XAF |
| `product` | string | non | max 15 | Identifiant produit |
| `reference` | string | oui | max 20, unique | Référence marchand (idempotence) |
| `service` | string | oui | `RESTFUL` | Service utilisé |
| `callback_url_code` | string | non* | max 12 | Code de l'URL de callback |
| `customer_account_number` | string | oui | max 23 | Numéro de téléphone / MSISDN du client |
| `merchant_operation_account_code` | string | oui | max 30 | Compte d'opération (`ACC_...`) |
| `transaction_type` | string | oui | `PAYMENT` | Type de transaction |
| `owner_charge` | string | oui | `CUSTOMER` ou `MERCHANT` | Qui supporte les frais |
| `owner_charge_operator` | string | non | `CUSTOMER` ou `MERCHANT` | Qui supporte les frais opérateur |
| `free_info` | string | non | max 15 | Information libre |
| `operator_code` | string | oui | voir [9](#9-énumérations-et-codes-opérateurs) | Opérateur qui traite la transaction |

\* `callback_url_code` est techniquement optionnel dans le schéma, mais indispensable pour recevoir le webhook de statut. Le SDK doit le considérer comme fortement recommandé.

**Exemple de requête**

```http
POST https://api.mypvit.pro/v2/{{code_url_payment}}/rest
X-Secret: {{secret_key}}
Content-Type: application/json

{
  "agent": "AGENT123",
  "amount": 150,
  "product": "PRODUCT123",
  "reference": "REF1234567890",
  "service": "RESTFUL",
  "callback_url_code": "{{callback_url_code}}",
  "customer_account_number": "074111111",
  "merchant_operation_account_code": "{{operation_account_code}}",
  "transaction_type": "PAYMENT",
  "owner_charge": "CUSTOMER",
  "owner_charge_operator": "CUSTOMER",
  "free_info": "Free Info",
  "operator_code": "AIRTEL_MONEY"
}
```

**Réponse 200**

```json
{
  "status": "PENDING",
  "status_code": "200",
  "operator": "AIRTEL_MONEY",
  "reference_id": "PAY23102400001",
  "merchant_reference_id": "REF1234567890",
  "merchant_operation_account_code": "ACC_1XXXXXXXX",
  "message": "Votre demande de paiement REF1234567890 a été initiée avec succès et est en cours de traitement. Veuillez patienter le statut définitif de votre transaction"
}
```

**Champs de réponse**

| Champ | Type | Description |
|---|---|---|
| `status` | string | `PENDING`, `SUCCESS`, `FAILED` ou `AMBIGUOUS` |
| `status_code` | string | Code de statut applicatif |
| `operator` | string | Opérateur ayant traité la transaction |
| `reference_id` | string | Identifiant PVit de la transaction (`PAY...`) |
| `merchant_reference_id` | string | Référence marchand envoyée dans `reference` |
| `merchant_operation_account_code` | string | Compte d'opération |
| `message` | string | Message lisible |

> L'exemple officiel de la page paiement peut afficher `SUCCESS` alors que le texte indique `PENDING`. Le paiement est asynchrone : traiter la réponse comme `PENDING` et attendre le webhook ou interroger le statut.

**Erreurs courantes** : `1009 INVALID_PHONE_NUMBER`, `3008 OPERATOR_SERVICE_NOT_ACTIVE`, `3011 CALLBACK_URL_NOT_ACTIVE`, `5000 TRANSACTION_REFERENCE_ALREADY_EXISTS`, `8000 CONSTRAINT_VIOLATION`.

---

### 6.3 Initier un remboursement

`POST /v2/{code_url_payment}/rest`

Reverse tout ou partie d'une somme à un client via l'opération `GIVE_CHANGE`. Contrairement au paiement, le remboursement est **synchrone** : la réponse porte directement le statut final (`SUCCESS` ou `FAILED`). Aucun webhook n'est nécessaire.

**Corps de la requête**

Mêmes champs que le paiement, avec :

| Champ | Valeur |
|---|---|
| `transaction_type` | `GIVE_CHANGE` |
| `service` | `RESTFUL` |
| `owner_charge` | `CUSTOMER` ou `MERCHANT` |

**Exemple de requête**

```json
{
  "agent": "AGENT123",
  "amount": 150,
  "product": "PRODUCT123",
  "reference": "REF1234567890",
  "service": "RESTFUL",
  "customer_account_number": "074111111",
  "merchant_operation_account_code": "{{operation_account_code}}",
  "transaction_type": "GIVE_CHANGE",
  "owner_charge": "MERCHANT",
  "owner_charge_operator": "CUSTOMER",
  "free_info": "Free Info",
  "operator_code": "AIRTEL_MONEY"
}
```

**Réponse 200**

```json
{
  "status": "SUCCESS",
  "status_code": "200",
  "operator": "AIRTEL_MONEY",
  "reference_id": "PAY23102400001",
  "merchant_reference_id": "REF1234567890",
  "merchant_operation_account_code": "ACC_1XXXXXXXX",
  "message": "Votre demande de paiement REF1234567890 a été initiée avec succès et est en cours de traitement. Veuillez patienter le statut définitif de votre transaction"
}
```

> Le champ `message` est générique et peut mentionner « paiement » même pour un remboursement. Se fier à `status`.

---

### 6.4 Paiement fractionné

`POST /v2/{code_url_payment}/rest`

Répartit un paiement entre plusieurs bénéficiaires en une seule transaction. La transaction est créée en `PENDING` ; le statut final est notifié par webhook.

**Champs spécifiques**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `beneficiaries` | array | oui | Liste des bénéficiaires |
| `sharing_type` | string | oui | `PERCENT` (pourcentage) ou `FIXED` (montant XAF) |

**Objet bénéficiaire**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `destination.kind` | string | oui | `MOBILE_MONEY` ou `PVIT_ACCOUNT` |
| `destination.operator_code` | string | oui | Doit correspondre à l'opérateur de la transaction |
| `destination.msisdn` | string | si `MOBILE_MONEY` | Numéro du bénéficiaire |
| `destination.msisdn_type` | string | si `MOBILE_MONEY` | `MERCHANT` ou `CUSTOMER` |
| `destination.account_operation_code` | string | si `PVIT_ACCOUNT` | Compte d'opération PVit (`ACC_...`) |
| `value` | number | oui | Pourcentage (`PERCENT`) ou montant XAF (`FIXED`) |
| `beneficiary_code` | string | non | Code du bénéficiaire |

**Exemple de requête**

```json
{
  "agent": "AGENT123",
  "amount": 150,
  "product": "PRODUCT123",
  "reference": "REF1234567890",
  "service": "RESTFUL",
  "beneficiaries": [
    {
      "destination": {
        "kind": "MOBILE_MONEY",
        "operator_code": "AIRTEL_MONEY",
        "msisdn": "24106000000",
        "msisdn_type": "MERCHANT",
        "account_operation_code": "ACC_2XXXXXXXX"
      },
      "value": 85,
      "beneficiary_code": "BEN123456"
    }
  ],
  "callback_url_code": "{{callback_url_code}}",
  "customer_account_number": "074111111",
  "merchant_operation_account_code": "{{operation_account_code}}",
  "transaction_type": "PAYMENT",
  "owner_charge": "CUSTOMER",
  "owner_charge_operator": "CUSTOMER",
  "free_info": "Free Info",
  "operator_code": "AIRTEL_MONEY",
  "sharing_type": "PERCENT"
}
```

**Réponse** : identique à celle d'un paiement (`TransactionResponse`), avec `status` initialement `PENDING`.

---

### 6.5 Générer un lien de paiement

`POST /{code_url_link}/link`

Génère un lien multi-canaux : Airtel Money, Moov Money, Orange Money, MTN Mobile Money, Visa/Mastercard. Le client est redirigé vers une page de paiement PVit, puis revient vers l'URL de succès ou d'échec.

> L'OpenAPI expose aussi une variante `/v2/{code_url_link}/link`. La documentation actuelle utilise le chemin sans `/v2`.

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `X-Secret` | oui | Clé secrète |
| `Content-Type` | oui | `application/json` |
| `X-Callback-MediaType` | non | `application/json` ou `application/xml` |

**Corps de la requête**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `agent` | string | non | Agent associé |
| `amount` | number | oui | Montant en XAF |
| `product` | string | non | Identifiant produit |
| `reference` | string | oui | Référence unique, max 20 |
| `service` | string | oui | `WEB`, `VISA_MASTERCARD` ou `RESTLINK` |
| `callback_url_code` | string | non* | Code du callback |
| `customer_account_number` | string | conditionnel | Requis si `service` = `RESTLINK` ou `VISA_MASTERCARD` |
| `merchant_operation_account_code` | string | oui | Compte d'opération |
| `transaction_type` | string | oui | `PAYMENT` |
| `owner_charge` | string | oui | `CUSTOMER` ou `MERCHANT` |
| `owner_charge_operator` | string | non | `CUSTOMER` ou `MERCHANT` |
| `free_info` | string | non | Information libre |
| `success_redirection_url_code` | string | oui | Code de l'URL de redirection succès |
| `failed_redirection_url_code` | string | oui | Code de l'URL de redirection échec |

\* Recommandé pour recevoir le statut final.

**Services de lien**

| Service | Comportement |
|---|---|
| `WEB` | Page de paiement web (mobile ou desktop). `customer_account_number` optionnel |
| `VISA_MASTERCARD` | Formulaire bancaire hébergé par PVit. `customer_account_number` requis |
| `RESTLINK` | Pas de redirection web : prompt de confirmation directement sur le téléphone. `customer_account_number` requis |

**Exemple de requête**

```json
{
  "agent": "AGENT123",
  "amount": 150,
  "product": "PRODUCT123",
  "reference": "REF1234567890",
  "service": "WEB",
  "callback_url_code": "{{callback_url_code}}",
  "customer_account_number": "074111111",
  "merchant_operation_account_code": "{{operation_account_code}}",
  "transaction_type": "PAYMENT",
  "owner_charge": "CUSTOMER",
  "owner_charge_operator": "MERCHANT",
  "free_info": "Free Info",
  "failed_redirection_url_code": "FAILURE123",
  "success_redirection_url_code": "SUCCESS123"
}
```

**Réponse 200**

```json
{
  "url": "https://checkout.mypvit.pro/PAY23102400001",
  "merchantReferenceId": "REF1234567890",
  "status": "SUCCESS",
  "statusCode": 200
}
```

**Champs de réponse**

| Champ | Type | Description |
|---|---|---|
| `url` | string | URL vers laquelle rediriger le client |
| `merchantReferenceId` | string | Référence marchand |
| `status` | string | Statut de création du lien |
| `statusCode` | integer | Code de statut |

> Le corps du webhook suit `X-Callback-MediaType` (`application/json` par défaut, ou `application/xml`).
>
> **Nommage** : l'exemple officiel de la page « lien de paiement » utilise `operator_owner_charge`, tandis que le schéma OpenAPI utilise `owner_charge_operator`. Le SDK doit envoyer `owner_charge_operator` (nom du schéma) et peut accepter l'alias en lecture pour rester tolérant.

---

### 6.6 Vérifier le statut d'une transaction

`GET /{code_url_status}/status`

À utiliser en secours si le webhook n'est pas reçu, ou pour une vérification manuelle/automatisée.

**En-têtes**

| En-tête | Obligatoire |
|---|---|
| `X-Secret` | oui |

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `transactionId` | string | oui | Identifiant de la transaction à consulter |
| `accountOperationCode` | string | oui | Compte d'opération (`ACC_...`) |
| `transactionOperation` | string | oui | `PAYMENT` ou `GIVE_CHANGE` |

> **Ambiguïté documentaire** : l'OpenAPI décrit `transactionId` comme la « référence marchand » (`REF...`), et l'exemple de la page statut utilise `REF1234567890`. Certains extraits de la vue d'ensemble utilisent l'identifiant PVit (`PAY...`). Prévoir une méthode qui accepte les deux et documenter le comportement réel constaté.

**Exemple de requête**

```http
GET https://api.mypvit.pro/{{code_url_status}}/status?transactionId=REF1234567890&accountOperationCode={{operation_account_code}}&transactionOperation=PAYMENT
X-Secret: {{secret_key}}
```

**Réponse 200**

```json
{
  "date": "23/10/2024 12:39:08",
  "status": "SUCCESS",
  "amount": 150,
  "fees": 3.5,
  "operator": "AIRTEL_MONEY",
  "merchant_reference_id": "REF1234567890",
  "customer_account_number": "074111111",
  "merchant_operation_account_code": "ACC_1XXXXXXXX"
}
```

**Champs de réponse**

| Champ | Type | Description |
|---|---|---|
| `date` | string | Date du statut |
| `status` | string | `PENDING`, `SUCCESS`, `FAILED` ou `AMBIGUOUS` |
| `amount` | number | Montant de la transaction |
| `fees` | number | Frais appliqués |
| `operator` | string | Opérateur |
| `merchant_reference_id` | string | Référence marchand |
| `customer_account_number` | string | Numéro du client |
| `merchant_operation_account_code` | string | Compte d'opération |

**Erreurs** : `4006 TRANSACTION_NOT_FOUND`, `422` (contraintes), `8000 CONSTRAINT_VIOLATION`.

---

### 6.7 Obtenir les frais

`GET /v2/{code_url_fees}/get-fees`

Calcule les frais avant l'initiation d'un paiement.

**En-têtes**

| En-tête | Obligatoire |
|---|---|
| `X-Secret` | oui |

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `accountOperationCode` | string | oui | Compte d'opération |
| `transactionType` | string | oui | `PAYMENT` ou `GIVE_CHANGE` |
| `amount` | number | oui | Montant en XAF |
| `operatorCode` | string | oui | Code opérateur |

**Exemple de requête**

```http
GET https://api.mypvit.pro/v2/{{code_url_fees}}/get-fees?accountOperationCode={{operation_account_code}}&transactionType=PAYMENT&amount=150&operatorCode=AIRTEL_MONEY
X-Secret: {{secret_key}}
```

**Réponse 200**

```json
{
  "fees": 3.5,
  "totalAmount": 153.5
}
```

| Champ | Type | Description |
|---|---|---|
| `fees` | number | Frais calculés |
| `totalAmount` | number | Montant total (montant + frais) |

---

### 6.8 Consulter le solde

`GET /{code_url_balance}/balance`

**En-têtes**

| En-tête | Obligatoire |
|---|---|
| `X-Secret` | oui |

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `accountOperationCode` | string | oui | Compte d'opération |

**Exemple de requête**

```http
GET https://api.mypvit.pro/{{code_url_balance}}/balance?accountOperationCode={{operation_account_code}}
X-Secret: {{secret_key}}
```

**Réponse 200**

```json
{
  "balance": 1500,
  "merchant_operation_account_code": "ACC_1XXXXXXXX"
}
```

| Champ | Type | Description |
|---|---|---|
| `balance` | number | Solde disponible en XAF |
| `merchant_operation_account_code` | string | Compte d'opération |

---

### 6.9 Vérification KYC

`GET /v2/{code_url_kyc}/kyc`

Vérifie les informations d'identité associées à un numéro client. Cette API est **obligatoire** dans la checklist d'intégration PVit.

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `customerAccountNumber` | string | oui | Numéro de téléphone / MSISDN du client |
| `operatorCode` | string | oui | Code de l'opérateur |

> La documentation et l'OpenAPI n'affichent pas d'en-tête `X-Secret` pour cet endpoint. À vérifier avec PVit selon l'environnement ; le SDK peut le rendre optionnel.

**Exemple de requête**

```http
GET https://api.mypvit.pro/v2/{{code_url_kyc}}/kyc?customerAccountNumber=074111111&operatorCode=AIRTEL_MONEY
```

**Réponse 200**

```json
{
  "data": {
    "firstname": "John Doe"
  }
}
```

La réponse V2 encapsule les informations dans `data`, dont le contenu peut varier selon l'opérateur et le pays.

**Variante V1** : `GET /{code_url_kyc}/kyc?customerAccountNumber=...` retourne :

```json
{
  "full_name": "John Doe",
  "customer_account_number": "074111111",
  "is_active": true
}
```

---

### 6.10 Lister les pays

`GET /v2/{code_url_countries}/get-countries`

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `Accept` | non | `application/json` |

**Réponse 200**

La documentation présente un objet pays :

```json
{
  "name": "Gabon",
  "iso_code": "GA",
  "status": true
}
```

En pratique, l'endpoint retourne la liste des pays couverts. Le SDK doit modéliser un tableau d'objets :

| Champ | Type | Description |
|---|---|---|
| `name` | string | Nom du pays |
| `iso_code` | string | Code ISO 3166-1 alpha-2 (`GA`, `CM`, etc.) |
| `status` | boolean | Pays actif ou non |

Pays CEMAC couverts : Gabon (`GA`), Cameroun (`CM`), République centrafricaine (`CF`), Tchad (`TD`), Congo (`CG`), Guinée équatoriale (`GQ`).

---

### 6.11 Lister les opérateurs

`GET /v2/{code_url_operators}/get-operators?country-code=GA`

> La documentation actuelle utilise le chemin `/get-operators`. L'OpenAPI expose aussi `/v2/{code-url}/operators`. Le SDK doit privilégier `/get-operators`.

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `country-code` | string | oui | Code ISO 3166-1 alpha-2 (`GA`, `CM`, ...) |

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `Accept` | non | `application/json` |

**Réponse 200**

La documentation présente un opérateur :

```json
{
  "name": "Airtel Money",
  "active": true,
  "slug": "airtel-money",
  "image_path": "images/logos/mini/airtel-money.png",
  "prefix": "AIRTEL",
  "country": {
    "name": "Gabon",
    "iso_code": "GA",
    "status": true
  }
}
```

Le SDK doit modéliser un tableau d'opérateurs avec les champs ci-dessus. Ne pas figer la liste côté client.

---

### 6.12 Générer un QR code

`GET /v2/{code_url_qrcode}/generate-qr-code`

Génère un QR code interopérable GIMAC, statique ou dynamique.

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `X-Secret` | oui | Clé secrète |
| `Accept` | non | `application/json` (défaut) ou `image/png` |

**Paramètres de requête**

| Nom | Type | Obligatoire | Description |
|---|---|---|---|
| `accountOperationCode` | string | oui | Compte d'opération |
| `terminalId` | string | oui | Identifiant du terminal |
| `callbackUrlCode` | string | oui | Code du callback |
| `amount` | string | conditionnel | Requis pour un QR code dynamique |
| `reference` | string | conditionnel | Requis pour un QR code dynamique |
| `transactionType` | string | non | Type de transaction |

**Exemple de requête**

```http
GET https://api.mypvit.pro/v2/{{code_url_qrcode}}/generate-qr-code?accountOperationCode={{operation_account_code}}&amount=150&terminalId=12345&reference=REF1234567890&callbackUrlCode={{callback_url_code}}
X-Secret: {{secret_key}}
Accept: application/json
```

**Réponse 200 (JSON)**

```json
{
  "status": "SUCCESS",
  "reference_id": "PAYQR150925030686",
  "merchant_reference_id": "REF1234567890",
  "data": "00020101021235370014A00000065610100105430010206G5HRE35204601153039505802GA5906AYIMAN6006AKANDA62710517PAYQR150925030686110340250390014A00000065610100117merchant_purchase540315063046F25"
}
```

Avec `Accept: image/png`, la réponse est un flux binaire PNG.

---

### 6.13 Reporting

Le reporting permet d'exporter les transactions d'un compte d'opération. Le fichier est généré en arrière-plan, puis suivi et téléchargé via deux appels distincts.

**Limites**

| Limite | Valeur |
|---|---|
| Période maximale | 6 mois |
| Lignes maximales | 500 000 par export |
| Exports simultanés | 3 par compte d'opération |
| Rétention du fichier | 7 jours |
| URL de notification | HTTPS publiquement joignable |

#### 6.13.1 Demander un export

`POST /v2/{code_url_report}/reports`

**En-têtes**

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `X-Secret` | oui | Clé secrète |
| `Content-Type` | oui | `application/json` |

**Corps de la requête**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `operation_account_code` | string | oui | Compte d'opération à exporter (`ACC_...`) |
| `start_date` | string (date) | oui | Début de période incluse, `AAAA-MM-JJ` |
| `end_date` | string (date) | oui | Fin de période incluse, `AAAA-MM-JJ`, pas dans le futur |
| `format` | string | oui | `CSV`, `JSONL` ou `XLSX` |
| `status` | string[] | non | Statuts à retenir ; absent = tous |
| `operation` | string[] | non | Opérations à retenir ; absent = toutes |
| `country` | string[] | non | Pays ISO-3166 alpha-2 ; absent = tous |
| `operator` | string[] | non | Opérateurs ; absent = tous |
| `order_by` | string | non | Colonne de tri (défaut `transaction_date`) |
| `order_direction` | string | non | `ASC` ou `DESC` (défaut `DESC`) |
| `limit` | integer | non | Plafond de lignes, écrêté à 500 000 |
| `notification_url` | string | non | URL HTTPS appelée à la fin de la génération |

**Exemple de requête**

```json
{
  "operation_account_code": "{{operation_account_code}}",
  "start_date": "2026-07-01",
  "end_date": "2026-07-31",
  "format": "CSV",
  "status": ["SUCCESS"],
  "operation": ["PAYMENT"],
  "country": ["GA"],
  "operator": ["AIRTEL_MONEY", "MOOV_MONEY"],
  "order_by": "transaction_date",
  "order_direction": "DESC",
  "limit": 100000,
  "notification_url": "https://marchand.example.com/hooks/pvit-reports"
}
```

**Réponses**

| Statut HTTP | Signification |
|---|---|
| `202` | Demande acceptée, génération lancée |
| `200` | Demande identique déjà en cours : le job existant est renvoyé, `reused` vaut `true` |
| `422` | Période, format, filtre, tri ou URL invalide |
| `429` | Trop d'exports en cours pour ce compte |

**Exemple de réponse (202)**

```json
{
  "job_id": "0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa",
  "status": "PENDING",
  "operation_account_code": "ACC_69D6187BBCE15",
  "format": "CSV",
  "requested_at": "2026-08-17T09:14:22",
  "expires_at": "2026-08-24T09:14:22",
  "status_url": "/v2/{code_url_report}/reports/0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa"
}
```

#### 6.13.2 Suivre un export

`GET /v2/{code_url_report}/reports/{jobId}`

**En-têtes**

| En-tête | Obligatoire |
|---|---|
| `X-Secret` | oui |

**Paramètres**

| Nom | Emplacement | Obligatoire | Description |
|---|---|---|---|
| `jobId` | path | oui | Identifiant de l'export |
| `operationAccountCode` | query | oui | Compte d'opération propriétaire |

**Réponse 200**

```json
{
  "job_id": "0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa",
  "status": "READY",
  "operation_account_code": "ACC_69D6187BBCE15",
  "format": "CSV",
  "requested_at": "2026-08-17T09:14:22",
  "started_at": "2026-08-17T09:14:31",
  "finished_at": "2026-08-17T09:16:04",
  "expires_at": "2026-08-24T09:14:22",
  "row_count": 12043,
  "file_size_bytes": 1840233,
  "checksum_sha256": "9f2b1c7d4e5a6b8c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c",
  "file_name": "PVIT_REPORT_ACC_69D6187BBCE15_20260701_20260731.csv",
  "status_url": "/v2/{code_url_report}/reports/0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa",
  "download_url": "/v2/{code_url_report}/reports/0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa/download"
}
```

**Statuts**

| Statut | Signification |
|---|---|
| `PENDING` | En file d'attente |
| `RUNNING` | Génération en cours |
| `READY` | Fichier disponible, `download_url` renseignée |
| `FAILED` | Échec, `error_code` donne la cause |
| `EXPIRED` | Rétention de 7 jours écoulée |

**Codes d'échec connus** : `ROW_LIMIT_EXCEEDED`, `STORAGE_UNAVAILABLE`, `EXPORT_TIMEOUT`, `INTERNAL`. Toute valeur inattendue doit être traitée comme un échec générique.

#### 6.13.3 Télécharger un export

`GET /v2/{code_url_report}/reports/{jobId}/download`

**En-têtes**

| En-tête | Obligatoire |
|---|---|
| `X-Secret` | oui |

**Paramètres**

| Nom | Emplacement | Obligatoire |
|---|---|---|
| `jobId` | path | oui |
| `operationAccountCode` | query | oui |

**Réponse 200**

Flux binaire du fichier (`text/csv`, `application/x-ndjson` ou `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).

- `Content-Disposition` contient le nom du fichier.
- `ETag` contient l'empreinte SHA-256 du contenu : la comparer avec `checksum_sha256` pour vérifier l'intégrité.

**Erreurs**

| HTTP | Signification |
|---|---|
| `403` | Téléchargement refusé pour ce compte |
| `409` | Export encore en cours |
| `410` | Export expiré |
| `422` | Génération échouée |
| `503` | Autorisation de téléchargement indisponible, réessayer |

---

## 7. Webhooks

Deux webhooks distincts existent :

1. **Statut de transaction** : envoyé par PVit à votre URL de callback après traitement d'un paiement.
2. **Reporting** : envoyé à `notification_url` lorsqu'un export est terminé.

> Aucun de ces webhooks n'est un endpoint PVit : ce sont des APIs que **vous** exposez.

### 7.1 Webhook de statut de transaction

**Ce que vous devez exposer**

- Une URL publiquement joignable, enregistrée dans l'espace marchand, puis référencée par `callback_url_code`.
- Une route `POST`.
- Le format du corps suit `X-Callback-MediaType` : `application/json` (défaut) ou `application/xml`. Cela ne s'applique qu'aux transactions `PAYMENT`.

**Exemple de payload reçu**

```json
{
  "transactionId": "PAY23102400001",
  "merchantReferenceId": "REF1234567890",
  "status": "SUCCESS",
  "amount": 150,
  "customerID": "074111111",
  "fees": 3.5,
  "totalAmount": 155,
  "chargeOwner": "CUSTOMER",
  "freeInfo": "Test payment",
  "transactionOperation": "PAYMENT",
  "code": 200,
  "operator": "AIRTEL_MONEY",
  "accountOperationCode": "ACC_1XXXXXXXX",
  "operatorOwnerCharge": "CUSTOMER",
  "operatorFees": 1.5,
  "amountCredited": 150
}
```

**Champs**

| Champ | Type | Description |
|---|---|---|
| `transactionId` | string | Identifiant PVit de la transaction |
| `merchantReferenceId` | string | Référence marchand |
| `status` | string | `SUCCESS` ou `FAILED` (statut final) |
| `amount` | number | Montant de la transaction |
| `customerID` | string | Numéro du client |
| `fees` | number | Frais |
| `totalAmount` | number | Montant total |
| `chargeOwner` | string | Qui supporte les frais |
| `freeInfo` | string | Information libre |
| `transactionOperation` | string | `PAYMENT` ou `GIVE_CHANGE` |
| `code` | number | Code de statut à renvoyer dans l'accusé de réception |
| `operator` | string | Opérateur |
| `accountOperationCode` | string | Compte d'opération |
| `operatorOwnerCharge` | string | Qui supporte les frais opérateur |
| `operatorFees` | number | Frais opérateur |
| `amountCredited` | number | Montant crédité |

**Accusé de réception obligatoire**

Répondre **HTTP 200** avec un JSON qui renvoie dynamiquement `transactionId` et le `code` reçu :

```json
{
  "transactionId": "PAY23102400001",
  "responseCode": 200
}
```

Règles strictes :

- Extraire `transactionId` et `code` du payload reçu, ne jamais coder les valeurs en dur.
- `responseCode` doit reprendre la valeur du champ `code` reçu.
- Sans cet écho dynamique, la transaction est marquée « Échec de notification » côté PVit.

**Sécurité et fiabilité**

- Le webhook de paiement n'est pas signé. Le traiter comme une **indication non fiable** : revérifier le statut via l'API `Check Status` avant de valider une commande.
- Activer une liste blanche d'IP pour n'accepter que les adresses PVit (voir [10](#10-règles-dintégration-et-production)).
- Être idempotent : la même notification peut être reçue plusieurs fois. Utiliser `merchantReferenceId` pour éviter un double crédit.
- Sans callback après un délai raisonnable (environ 3 minutes), interroger l'API de statut. Ne jamais conclure à un échec sur la seule absence de callback.

### 7.2 Webhook de reporting

Quand un export se termine, PVit appelle l'URL fournie dans `notification_url`. Cette notification **signale** la disponibilité du fichier ; elle ne transporte jamais le fichier.

**Événements**

| Événement | Signification |
|---|---|
| `report.completed` | Fichier disponible, métadonnées renseignées |
| `report.failed` | Génération échouée, `error_code` donne la cause |

**En-têtes**

| En-tête | Description |
|---|---|
| `X-PVit-Event` | `report.completed` ou `report.failed` |
| `X-PVit-Signature` | Signature `v1=...` en hexadécimal minuscule |
| `X-PVit-Signature-Timestamp` | Horodatage Unix en secondes |
| `X-PVit-Delivery-Id` | Identifiant de remise, constant sur tous les rejeux (clé d'idempotence) |

**Payload**

```json
{
  "event": "report.completed",
  "job_id": "0f3c9c02-8b64-4f0e-9a1d-2c9f7b4e51aa",
  "operation_account_code": "ACC_69D6187BBCE15",
  "status": "READY",
  "format": "CSV",
  "row_count": 12043,
  "file_size_bytes": 1840233,
  "checksum_sha256": "9f2b1c7d4e5a6b8c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c",
  "file_name": "PVIT_REPORT_ACC_69D6187BBCE15_20260701_20260731.csv",
  "requested_at": "2026-08-17T09:14:22",
  "finished_at": "2026-08-17T09:16:04",
  "expires_at": "2026-08-24T09:14:22",
  "error_code": null
}
```

**Vérification de la signature**

- La clé de signature est la **clé secrète du compte d'opération**, celle envoyée dans `X-Secret`.
- Le message signé est `timestamp + "." + corps`, où le corps est le **texte brut reçu**.
- Signer les octets exacts : ne pas désérialiser puis re-sérialiser le JSON.
- Calcul : HMAC-SHA256 avec la clé secrète, encodé en hexadécimal minuscule.
- Comparer les signatures en temps constant.
- Refuser un horodatage qui s'écarte de plus de **5 minutes** de l'heure courante (protection contre le rejeu).
- Une rotation de la clé secrète invalide les notifications en vol ; les remises suivantes sont signées avec la clé courante.

**Accusé de réception**

Répondre **2xx** dès que la notification est enregistrée, sans attendre le téléchargement :

```json
{
  "received": true
}
```

**Remises et rejeux**

- Jusqu'à **5 tentatives**, espacées de 5 minutes, 15 minutes, 1 heure puis 6 heures.
- Toutes les tentatives portent le même `X-PVit-Delivery-Id` : ignorer un identifiant déjà traité.
- Après épuisement, la notification est abandonnée, mais le téléchargement reste disponible.
- Un webhook en panne n'empêche jamais un export d'aboutir.

---

## 8. Erreurs

### Format d'erreur

```json
{
  "date": "23102024-153045",
  "status_code": 8000,
  "error": "CONSTRAINT_VIOLATION",
  "message": "The request contains data that violates database or application constraints.",
  "messages": ["..."],
  "path": "/api/v1/resource",
  "errors": {
    "field": "detail"
  }
}
```

| Champ | Type | Description |
|---|---|---|
| `date` | string | Horodatage `ddMMyyyy-HHmmss` |
| `status_code` | integer | Code applicatif de l'erreur |
| `error` | string | Type d'erreur |
| `message` | string | Message détaillé |
| `messages` | string[] | Messages de validation |
| `path` | string | Chemin de la requête |
| `errors` | object | Détails supplémentaires par champ |

### Codes d'erreur

| Code | Type | HTTP | Message |
|---|---|---|---|
| 500 | SOMETHING_WENT_WRONG | 500 | Something went wrong, please contact support |
| 1000 | INVALID_MERCHANT_IP_ADDRESS | 400 | The ip address is invalid for this merchant |
| 1001 | INVALID_ENVIRONMENT | 400 | Operation account and URL envrionment mismatch |
| 1002 | INVALID_CALLBACK_URL_CODE | 400 | This callback URL is invalid |
| 1003 | INVALID_REDIRECTION_URL_CODE | 400 | This redirection URL is invalid |
| 1004 | INVALID_FAILED_REDIRECTION_URL_CODE | 400 | This failed redirection URL is invalid |
| 1005 | CUSTOMER_PIN_NOT_SET | 400 | The pin of the customer is not set |
| 1006 | NULL_TRANSACTION_TYPE_IDENTIFIER | 400 | The transaction type identifier is missing in the request. |
| 1007 | NULL_OPERATOR_IDENTIFIER | 400 | The operator identifier is missing in the request. |
| 1008 | MISSING_REQUEST_HEADER | 400 | A required header is missing in the request. |
| 1009 | INVALID_PHONE_NUMBER | 400 | The provided phone number is invalid. |
| 1010 | UNREADABLE_REQUEST_BODY | 400 | The server cannot read or parse the request body, possibly due to invalid syntax. |
| 1011 | INVALID_SECRET_KEY_RECEPTION_URL_CODE | 400 | This secret key reception URL is invalid |
| 1012 | MISSING_REQUEST_PARAM | 400 | Something went wrong, please contact support |
| 2000 | OPERATION_ACCOUNT_INSUFFICIENT_BALANCE | 402 | Insufficient balance for this transaction |
| 2001 | OPERATION_ACCOUNT_BALANCE_REACHED | 402 | The operation account balance limit has been reached. |
| 3000 | MERCHANT_NOT_ACTIVE | 403 | This merchant is not active |
| 3001 | OPERATION_ACCOUNT_NOT_ACTIVE | 403 | This operation account is not active |
| 3002 | NOT_ALLOWED_OPERATION_ACCOUNT_TRANSACTION_TYPE | 403 | This transaction type is not allowed for this operation account |
| 3003 | OPERATION_ACCOUNT_TRANSACTION_TYPE_NOT_ACTIVE | 403 | This transaction type is not active for this operation account |
| 3004 | SERVICE_NOT_ACTIVE | 403 | This service is not active |
| 3005 | TRANSACTION_TYPE_NOT_ACTIVE | 403 | This transaction type is not active |
| 3006 | OPERATOR_NOT_ACTIVE | 403 | This operator is not active |
| 3007 | OPERATOR_SERVICE_NOT_ALLOWED | 403 | The service is not allowed for this operator |
| 3008 | OPERATOR_SERVICE_NOT_ACTIVE | 403 | The service is not active for this operator |
| 3009 | OPERATOR_TYPE_TRANSACTION_NOT_ACTIVE | 403 | The transaction type is not active for this operator |
| 3010 | OPERATOR_TYPE_TRANSACTION_NOT_ALLOWED | 403 | The transaction type is not allowed for this operator |
| 3011 | CALLBACK_URL_NOT_ACTIVE | 403 | This callback URL is not active |
| 3012 | REDIRECTION_URL_NOT_ACTIVE | 403 | This redirection URL is not active |
| 3013 | FAILED_REDIRECTION_URL_NOT_ACTIVE | 403 | This failed redirection URL is not active |
| 3014 | CUSTOMER_BLOCKED | 403 | This customer is blocked |
| 3015 | REPATRIATION_ACCOUNT_IS_NOT_ACTIVE | 403 | This repatriation account is not active |
| 3016 | FORBIDDEN | 403 | The client is authenticated but does not have the necessary permissions. |
| 3017 | OPERATOR_AND_OPERATION_ACCOUNT_MISMATCH | 403 | The operation account is not compatible with the given client account number |
| 3018 | TRANSACTION_AMOUNT_TOO_LOW | 403 | The transaction amount is below the minimum allowed threshold |
| 3019 | TRANSACTION_MAX_AMOUNT_EXCEDED | 403 | The transaction amount exceeds the maximum allowed threshold |
| 3020 | SERVICE_NOT_SUPPORTED | 403 | Service not supported by this operation account |
| 3021 | SECRET_KEY_RECEPTION_URL_NOT_ACTIVE | 403 | The secret key reception URL is not active |
| 3022 | CUSTOMER_PIN_NOT_SET | 403 | The pin of the customer is not set |
| 3023 | CUSTOMER_UNKNOWN | 403 | This customer is unknown |
| 3100 | AUTHENTICATION_FAILED | 403 | Authenication failed |
| 4000 | API_NOT_FOUND | 404 | API not found |
| 4001 | MERCHANT_NOT_FOUND | 404 | This merchant is not found |
| 4002 | OPERATION_ACCOUNT_NOT_FOUND | 404 | This operation account is not found |
| 4003 | SERVICE_NOT_FOUND | 404 | This service is not found |
| 4004 | TRANSACTION_TYPE_NOT_FOUND | 404 | This transaction type is not found |
| 4005 | OPERATOR_NOT_FOUND | 404 | This operator is not found |
| 4006 | TRANSACTION_NOT_FOUND | 404 | The transaction is not found |
| 4007 | UNKNOWN_CUSTOMER | 404 | This customer is unknown |
| 4008 | REPATRIATION_ACCOUNT_NOT_FOUND | 404 | The repatriation account could not be found. |
| 4009 | REPATRIATION_ACCOUNT_NOT_ACTIVE | 403 | This repatriation account is not active |
| 5000 | TRANSACTION_REFERENCE_ALREADY_EXISTS | 409 | The reference [] already exists |
| 5001 | AMBIGUOUS_TRANSACTION | 409 | The transaction is ambiguous |
| 5002 | TRANSACTION_LINK_USED | 409 | This transaction has been used |
| 5003 | NULL_TRANSACTION_TYPE_IDENTIFIER | 501 | Transaction type identifier is null |
| 5400 | REPORT_DATE_RANGE_INVALID | 422 | The reporting period is invalid |
| 5401 | REPORT_DATE_RANGE_TOO_LARGE | 422 | The reporting period must not exceed the allowed range |
| 5402 | REPORT_FORMAT_INVALID | 422 | Invalid report format. Must match CSV\|JSONL\|XLSX |
| 5403 | REPORT_FILTER_VALUE_INVALID | 422 | A report filter value is invalid |
| 5404 | REPORT_ORDER_BY_INVALID | 422 | This report cannot be sorted on that column |
| 5405 | REPORT_NOTIFICATION_URL_INVALID | 422 | This notification url is not allowed |
| 5406 | REPORT_TOO_MANY_ACTIVE_JOBS | 429 | Too many reports are already being generated for this operation account |
| 5407 | REPORT_ROW_LIMIT_EXCEEDED | 422 | This report exceeds the maximum number of rows. Narrow the period or the filters |
| 5408 | REPORT_JOB_NOT_FOUND | 404 | This report is not found |
| 5409 | REPORT_NOT_READY | 409 | This report is not ready yet |
| 5410 | REPORT_EXPIRED | 410 | This report has expired |
| 5411 | REPORT_FAILED | 422 | This report could not be generated |
| 5412 | REPORT_ACCOUNT_NOT_FOUND | 404 | This operation account is not found |
| 5413 | REPORT_ACCOUNT_SECRET_UNAVAILABLE | 422 | The notification cannot be signed for this operation account |
| 5414 | REPORT_STORAGE_UNAVAILABLE | 503 | The report storage is temporarily unavailable |
| 5417 | REPORT_AUTHORIZATION_UNAVAILABLE | 503 | The report download cannot be authorized right now. Please retry |
| 6000 | TRANSACTION_EXPIRED | 410 | This transaction has expired |
| 7000 | HTTP_MEDIA_TYPE_NOT_SUPPORTED | 415 | The server does not support the media format of the request. |
| 8000 | CONSTRAINT_VIOLATION | 422 | The request contains data that violates database or application constraints. |
| 9000 | FEES_SCHEDULE_NOT_IMPLEMENTED | 501 | Fees schedule is not implemented for this amount |
| 9001 | OPERATOR_FEATURE_NOT_IMPLEMENTED | 501 | The requested feature for the operator is not implemented in the system. |
| 9002 | FEES_SCHEDULE_NOT_ACTIVE | 502 | Fees schedule is not active |
| 10000 | API_MAINTENANCE_MODE | 503 | API in maintenance mode |
| 10001 | UNAVAILABLE_SERVICE | 503 | The requested service is currently unavailable, possibly due to maintenance. |
| 10008 | SENDING_SECRET_ERROR | 503 | Error on sending secret key. Please retry or contact support |

---

## 9. Énumérations et codes opérateurs

### Statuts

```ts
type TransactionStatus = "PENDING" | "SUCCESS" | "FAILED" | "AMBIGUOUS";
type ReportStatus = "PENDING" | "RUNNING" | "READY" | "FAILED" | "EXPIRED";
```

### Opérations

```ts
type TransactionType = "PAYMENT" | "GIVE_CHANGE";
```

### Charge des frais

```ts
type ChargeOwner = "CUSTOMER" | "MERCHANT";
```

### Services

```ts
type PaymentService = "RESTFUL";
type LinkService = "WEB" | "VISA_MASTERCARD" | "RESTLINK";
```

### Formats et erreurs de reporting

```ts
type ReportFormat = "CSV" | "JSONL" | "XLSX";
type ReportErrorCode =
  | "ROW_LIMIT_EXCEEDED"
  | "STORAGE_UNAVAILABLE"
  | "EXPORT_TIMEOUT"
  | "INTERNAL";
```

### Codes opérateurs

La liste complète exposée par l'OpenAPI :

**Gabon**

```text
AIRTEL_MONEY, MOOV_MONEY, GAB_AIRTEL, GAB_MOOV, GAB_CLIKPAY,
GAB_BGFI_MOBILE, GAB_BGFI_BANK, GAB_ECOBANK_BANK, GAB_ECOBANK, GAB_FINAM
```

**Cameroun**

```text
CMR_ORANGE, CMR_MTN, CMR_ECOBANK_BANK, CMR_BICEC, CMR_SG,
CMR_AFRILAND_FIRST_BANK, CMR_CITY_BANK, CMR_CBC, CMR_UBC, CMR_NFC,
CMR_ECOBANK, CMR_UBA, CMR_BGFI, CMR_CCA_BANK, CMR_BANGE,
CMR_LA_REGIONALE, CMR_EXPRESS_UNION, CMR_FIRST_TRUST, CMR_BGFI_MOBILE,
CMR_BFI_MOBILE, CMR_ACCESS_BANK_GROUP, CMR_EXPRESS_UNION_GROUP,
CMR_YUP, CMR_YOOMEE, CMR_M2Y, CMR_DOHONE_MOBIL, CMR_INTOUCH_MERC,
CMR_TERRAPAY, CMR_FLUTTER_WAVE, CMR_PEEX, CMR_INTOUCH, CMR_DADANADA,
CMR_TRIANGLO_MFSA, CMR_JUBA_EXPRESS
```

**République centrafricaine**

```text
CAF_ORANGE, CAF_TELECEL, CAF_ECOBANK, CAF_BGFI, CAF_BGFI_BANK,
CAF_BGFI_MOBILE, CAF_BSIC, CAF_PROD_TESTER
```

**Guinée équatoriale**

```text
GNQ_MUNI, GNQ_MUNI_DINERO, GNQ_CCEI, GNQ_BGFI, GNQ_BANGE,
GNQ_ECOBANK, GNQ_BONAFIDE
```

**Congo**

```text
COG_AIRTEL, COG_MTN, COG_BGFI, COG_BGFI_BANK, COG_BGFI_MOBILE,
COG_BCI_MOBILE, COG_ECOBANK, COG_BCH
```

**Tchad**

```text
TCD_AIRTEL, TCD_MOOV, TCD_ECOBANK, TCD_BSIC
```

**Internationaux / génériques**

```text
VISA, VISA_MASTERCARD, BAMBOO_PAY, UBA, PAYPAL, UNKNOWN, AIRTEL, MOOV
```

> Les codes exacts à utiliser pour un pays donné doivent être confirmés via l'endpoint `get-operators` et avec PVit. Certains codes legacy (`AIRTEL`, `MOOV`) coexistent avec les codes préfixés (`GAB_AIRTEL`, `GAB_MOOV`, `AIRTEL_MONEY`, `MOOV_MONEY`).

---

## 10. Règles d'intégration et production

### Cycle de vie d'un paiement

1. Le backend appelle `POST /rest` avec `reference`.
2. PVit répond `PENDING` : la transaction est initiée, pas confirmée.
3. Le client valide sur son téléphone (PIN / USSD) ou sur la page hébergée.
4. PVit envoie le webhook de statut final.
5. Le backend revérifie via l'API de statut si nécessaire, puis crédite la commande de manière idempotente.

### Règles clés

- **Asynchrone** : ne jamais valider une commande sur la réponse `PENDING`.
- **Idempotence** : utiliser `reference` / `merchantReferenceId` pour éviter les doubles traitements.
- **Fallback** : sans callback après environ 3 minutes, interroger `Check Status`.
- **Accusé de réception** : répondre dynamiquement avec `transactionId` et `code` pour le webhook de paiement.
- **KYC** : implémenter l'API KYC avant toute transaction sensible.
- **Check Status** : implémenter l'API de statut comme mécanisme de secours obligatoire.
- **Webhook de reporting** : vérifier la signature HMAC, l'horodatage et le `X-PVit-Delivery-Id`.

### Checklist Sandbox

- Au moins 2 simulations de succès avec un montant **< 1 000 XAF**.
- Au moins 2 simulations d'échec avec un montant **> 1 000 XAF**.
- Gestion conforme du webhook pour chaque transaction, avec accusé de réception dynamique.
- Implémentation fonctionnelle de l'API KYC.
- Implémentation fonctionnelle de l'API Check Status.

### Production

1. **Créer les comptes d'opération de production**, chacun relié à un groupe d'opérateurs (Airtel, Moov, Orange, MTN, GIMAC, etc.).
2. **Filtrer les IP entrantes** : déclarer dans l'espace marchand les adresses publiques des serveurs autorisés à appeler PVit. Si la liste est vide, toutes les IP sont acceptées (fortement déconseillé).
3. **Filtrer les IP sortantes** : autoriser uniquement les IP PVit sur votre pare-feu pour les callbacks.

IP publiques PVit à whitelister pour `https://api.mypvit.pro` :

```text
176.31.65.18
176.31.65.20
176.31.65.21
13.59.249.167
```

### Sécurité

- Ne jamais exposer `X-Secret` dans du code frontend (React, Vue, Angular côté navigateur, mobile).
- Faire transiter les appels sensibles par un backend.
- Renouveler la clé toutes les heures (`expires_in: 3600`).
- Comparer les signatures de reporting en temps constant.
- Rejeter les webhooks de reporting dont l'horodatage dépasse 5 minutes.
- Traiter le webhook de paiement comme non fiable et revérifier le statut.

---

## 11. Implications pour le SDK

> La surface publique détaillée et à jour est documentée dans [`SDK_API_SURFACE.md`](./SDK_API_SURFACE.md). La section ci-dessous est une première ébauche.

### Architecture recommandée

- **Core framework-agnostic** : client HTTP basé sur `fetch` (navigateur/Node 18+) ou injectable, sans dépendance à React, Vue ou Angular.
- **Adapters** : wrappers fins pour Angular (service injectable), Vue (composable/plugin), React (hook/provider).
- **Server-side first** : le SDK complet (avec `X-Secret`) doit tourner côté serveur. Pour le navigateur, exposer uniquement un client qui appelle votre backend.
- **Gestion du token** : renouvellement automatique de `X-Secret` avant `expires_in`, avec verrou pour éviter les requêtes concurrentes.
- **Typage** : types TypeScript pour toutes les requêtes, réponses, statuts, erreurs et codes opérateurs.
- **Erreurs** : classe `PvitApiError` exposant `httpStatus`, `code`, `type`, `message`, `path`, `messages`, `errors`, `raw`.
- **Webhooks** : helpers `parsePaymentCallback`, `buildPaymentAck`, `verifyReportSignature`, `parseReportEvent`.
- **Polling** : helpers `waitForTransaction` et `waitForReport` avec backoff et timeout.

### Surface publique suggérée

```ts
interface PvitClientOptions {
  baseUrl?: string;                 // défaut: https://api.mypvit.pro
  operationAccountCode: string;
  codeUrls: {
    secret: string;
    payment: string;
    link: string;
    status: string;
    fees: string;
    balance: string;
    kyc: string;
    countries: string;
    operators: string;
    qrcode: string;
    report: string;
  };
  secret?: string;                  // si déjà obtenu
  secretPassword?: string;          // pour le renouvellement automatique
  fetch?: typeof fetch;
}

interface PvitClient {
  renewSecret(password?: string): Promise<RenewSecretResponse>;

  createPayment(input: PaymentInput): Promise<TransactionResponse>;
  refund(input: RefundInput): Promise<TransactionResponse>;
  splitPayment(input: SplitPaymentInput): Promise<TransactionResponse>;

  createLink(input: LinkInput): Promise<LinkResponse>;
  getStatus(input: StatusInput): Promise<StatusResponse>;
  getFees(input: FeesInput): Promise<FeesResponse>;
  getBalance(): Promise<BalanceResponse>;
  getKyc(input: KycInput): Promise<KycResponse>;
  getCountries(): Promise<Country[]>;
  getOperators(countryCode: string): Promise<Operator[]>;
  generateQrCode(input: QrCodeInput): Promise<QrCodeResponse | Blob>;

  createReport(input: ReportInput): Promise<ReportJob>;
  getReport(jobId: string): Promise<ReportJob>;
  downloadReport(jobId: string): Promise<ArrayBuffer>;
}

interface PaymentInput {
  amount: number;
  reference: string;
  customerAccountNumber: string;
  operatorCode: OperatorCode;
  merchantOperationAccountCode: string;
  callbackUrlCode?: string;
  ownerCharge: ChargeOwner;
  ownerChargeOperator?: ChargeOwner;
  agent?: string;
  product?: string;
  freeInfo?: string;
}

interface RefundInput extends Omit<PaymentInput, "transactionType"> {
  // transaction_type = GIVE_CHANGE
}

interface SplitPaymentInput extends PaymentInput {
  sharingType: "PERCENT" | "FIXED";
  beneficiaries: Beneficiary[];
}

interface LinkInput {
  amount: number;
  reference: string;
  service: LinkService;
  merchantOperationAccountCode: string;
  ownerCharge: ChargeOwner;
  ownerChargeOperator?: ChargeOwner;
  customerAccountNumber?: string;
  callbackUrlCode?: string;
  successRedirectionUrlCode: string;
  failedRedirectionUrlCode: string;
  agent?: string;
  product?: string;
  freeInfo?: string;
}
```

### Points de vigilance pour les adapters

- Le SDK navigateur ne doit **jamais** contenir le mot de passe API ni la clé `X-Secret`.
- Les appels de renouvellement de clé doivent être centralisés côté serveur.
- Les URLs de callback doivent être publiques (pas de `localhost`).
- Les montants doivent être envoyés en nombres entiers XAF (ou nombres décimaux si PVit l'exige) ; ne pas convertir en centimes.
- Le champ `reference` doit être généré de façon unique et stable par commande.
- Le SDK doit exposer les statuts `AMBIGUOUS` et prévoir une politique de retry/polling.
- Le webhook de reporting doit être vérifié avant tout téléchargement.

---

## Sources

- Documentation officielle : <https://docs.mypvit.pro>
- Guide d'intégration Sandbox : <https://docs.mypvit.pro/fr/intro/integration-guide>
- Guide de production : <https://docs.mypvit.pro/fr/intro/production-guide>
- Référence API : <https://docs.mypvit.pro/fr/api/payment>
- Webhook de statut : <https://docs.mypvit.pro/fr/webhooks/status>
- Webhook de reporting : <https://docs.mypvit.pro/fr/webhooks/reports>
- Codes d'erreur : <https://docs.mypvit.pro/fr/errors/codes>
- Collection Postman : <https://docs.mypvit.pro/postman/mypvit.postman_collection.json>
- Site PVit : <https://mypvit.pro>
