# Liste complète des champs du template DAT

## Cette liste référence TOUS les champs à remplir dans le document

### 📋 1. IDENTIFICATION (Étape 1)
- `titre_projet` (string, requis) - Nom du projet
- `version` (string) - Version du document (ex: "1.0")
- `date` (string auto) - Date de génération
- `chef_projet` (string) - Nom du chef de projet
- `contact_tech` (string) - Contact technique
- `description_doc` (string) - Description de cette version du document

### 📝 2. DESCRIPTION FONCTIONNELLE (Étape 2)

#### 2.1 Objet du document
- `objet_document` (HTML/rich text) - Description fonctionnelle de l'application

#### 2.2 Documents de référence
- `documents_reference` (array of objects):
  ```javascript
  {
    emetteur: string,    // Ex: "ANSSI"
    document: string,    // Ex: "Guide PSSI"
    version: string      // Ex: "2.0"
  }
  ```

#### 2.3 Glossaire
- `glossaire` (array of objects):
  ```javascript
  {
    abreviation: string,     // Ex: "DAT"
    signification: string    // Ex: "Document d'Architecture Technique"
  }
  ```

### 👥 3. ACTEURS (Étape 3)
- `acteurs` (array of objects):
  ```javascript
  {
    acteur: string,         // Ex: "Population PN/GN"
    role: string,           // Ex: "Utilisateur", "Administrateur"
    droits: string,         // Ex: "Lecture, Écriture"
    commentaires: string    // Ex: "Accès restreint"
  }
  ```

### 🏗️ 4. ARCHITECTURE & BRIQUES FONCTIONNELLES (Étape 4)

#### 4.1 Briques fonctionnelles
- `briques_fonctionnelles` (array of objects):
  ```javascript
  {
    brique: string,          // Ex: "Frontend", "Backend", "Base de données"
    description: string      // Description de l'implémentation
  }
  ```

#### 4.2 Schémas (optionnel)
- `has_schema` (boolean) - Indique s'il y a des schémas
- `schema_description` (string) - Description générale des schémas
- `schemas` (array of objects):
  ```javascript
  {
    titre: string,       // Titre du schéma
    description: string, // Description
    image: string        // URL ou path de l'image
  }
  ```

#### 4.3 Choix technologiques
- `choix_technologiques` (array of objects) - Généré automatiquement depuis `technos`
  ```javascript
  {
    tiers: string,     // Ex: "Système d'exploitation"
    produit: string,   // Ex: "Rocky Linux"
    version: string,   // Ex: "9.2"
    statut: string     // Ex: "⚠️ Assujetti" ou ""
  }
  ```

- `technos` (object) - Structure source pour générer `choix_technologiques`:
  ```javascript
  {
    os: [
      {
        nom: string,
        version: string,
        statut: "valide"|"recommande"|"fin_support_proche"|"assujetti"
      }
    ],
    langages: [ /* même structure */ ],
    frameworks_frontend: [ /* même structure */ ],
    frameworks_backend: [ /* même structure */ ],
    bases_donnees: [ /* même structure */ ],
    serveurs_web: [ /* même structure */ ],
    sso_auth: [ /* même structure */ ]
  }
  ```

#### 4.4 Segmentation
- `segmentation_dr` (string) - "Oui" ou "Non" - Données DR ou SIE

### 🔄 5. ÉCHANGES DE DONNÉES (Étape 5)
- `echanges_donnees` (array of objects):
  ```javascript
  {
    type_echange: string,            // Ex: "Récupération rapports"
    brique_fonctionnelle: string,    // Ex: "Flux d'ingestion"
    source: string,                  // Ex: "Serveurs BR"
    destination: string,             // Ex: "Mon Application"
    type_donnees: string,            // Ex: "PDF, JSON"
    volumetrie: string,              // Ex: "2 Go/jour"
    frequence: string,               // Ex: "Toutes les 10 min"
    frequenceechange: string,        // (duplicate de frequence)
    hno: string                      // "Oui" ou "Non" - HNO uniquement
  }
  ```

### 🔧 6. ARCHITECTURE DÉTAILLÉE (Étape 6)

#### 6.1 Descriptions techniques
- `description_architecture` (HTML/rich text) - Schéma d'architecture détaillé
- `description_authentification` (HTML/rich text) - Mécanisme d'authentification
- `description_administrationtechnique` (HTML/rich text) - Admin technique (SSH, etc.)
- `description_adminfonctionnelle` (HTML/rich text) - Admin fonctionnelle
- `description_interapplicative` (HTML/rich text) - Communication inter-applicative

#### 6.2 DNS
- `dns_nom` (array of objects):
  ```javascript
  {
    nom_dns: string,           // Ex: "monapp.gendarmerie.fr"
    machine_associe: string    // Ex: "VM-Frontend"
  }
  ```

### ♻️ 7. CYCLE DE VIE (Étape 7)
- `deploiement` (HTML/rich text) - Procédure de déploiement
- `migration_reprise` (HTML/rich text) - Migration/Reprise de données
- `supervision` (HTML/rich text) - Supervision et observabilité
- `sauvegarde_restauration` (HTML/rich text) - Stratégie de backup

### 🖥️ 8. INFRASTRUCTURE - MACHINES VIRTUELLES (Étape 8)
- `vms` (array of objects):
  ```javascript
  {
    nom: string,                // Ex: "VM-Frontend-Prod"
    environnement: string,      // "Prod", "Pré-prod", "Qualif", "Dev", "Formation"
    role: string,               // Ex: "Serveur applicatif"
    os: string,                 // Ex: "Rocky Linux 9"
    cpu: number,                // Nombre de vCPU
    ram: number,                // RAM en Go
    stockage: number,           // (non utilisé dans le template actuel, mais utile)
    resilience: string          // "actif/actif", "actif/passif", "aucune"
  }
  ```

### 🔗 9. DÉPENDANCES (Étape 9)

#### 9.1 Dépendances externes sur mon application
- `dependances_externes` (array of objects):
  ```javascript
  {
    dependance: string,    // Ex: "SSO Proxyma"
    impact: string         // Impact si indisponible
  }
  ```

#### 9.2 Dépendances de mon application sur services externes
- `dependance_app_externes` (array of objects):
  ```javascript
  {
    name_application: string,        // Ex: "Module Search"
    description_impact: string       // Impact sur autres applications
  }
  ```

### ✅ 10. PLANIFICATION & FINALISATION (Étape 10)

#### 10.1 Planification
- `date_installation` (date) - Date souhaitée d'installation (format YYYY-MM-DD)
- `date_ouverture` (date) - Date souhaitée d'ouverture du service
- `contraintes` (string) - Contraintes particulières du projet

#### 10.2 Niveau de service
- `niveau_services` (string) - Ex: "Standard", "Renforcé", "Critique (24/7)"

---

## 📊 Résumé statistique

### Champs simples (string/number/boolean): 18
- titre_projet, version, date, chef_projet, contact_tech, description_doc
- objet_document, segmentation_dr, description_architecture
- description_authentification, description_administrationtechnique
- description_adminfonctionnelle, description_interapplicative
- deploiement, migration_reprise, supervision, sauvegarde_restauration
- niveau_services, date_installation, date_ouverture, contraintes

### Tableaux dynamiques: 10
- documents_reference
- glossaire
- acteurs
- briques_fonctionnelles
- choix_technologiques (généré depuis technos)
- echanges_donnees
- dns_nom
- vms
- dependances_externes
- dependance_app_externes

### Champs HTML (rich text): 6
- objet_document
- description_architecture
- description_authentification
- description_administrationtechnique
- description_adminfonctionnelle
- description_interapplicative
- deploiement
- migration_reprise
- supervision
- sauvegarde_restauration

### Structures complexes: 2
- technos (objet avec 7 catégories)
- schemas (array, optionnel)

---

## 🎯 Champs OBLIGATOIRES pour validation

Les champs marqués comme **requis** dans la validation:

1. `titre_projet` ✅ (minimum 1 caractère, maximum 200)
2. `objet_document` (recommandé mais pas bloquant)
3. Au moins 1 VM avec:
   - `nom` ✅
   - `cpu` >= 1 ✅
   - `ram` >= 1 ✅

Tous les autres champs sont **optionnels** mais fortement recommandés pour un DAT complet.

---

## 💡 Notes d'implémentation

### Formats de données

**Dates:**
- Format input: `YYYY-MM-DD` (input HTML date)
- Format output: `DD/MM/YYYY` (formaté par `format_date_fr()`)

**HTML/Rich text:**
- Accepte: `<p>`, `<br>`, `<strong>`, `<em>`, `<ul>`, `<ol>`, `<li>`, `<b>`, `<i>`, `<u>`, `<h1-6>`, `<hr>`, `<table>`, etc.
- Nettoyé par `bleach.clean()`
- Converti en Word natif via `htmldocx` + `docxcompose`

**Technos:**
- Statuts possibles: `valide`, `recommande`, `fin_support_proche`, `assujetti`
- Les technologies "assujetti" déclenchent un warning visuel dans l'UI
- Format généré pour le document: tableau avec colonnes [Tiers, Produit, Version, Statut]

### Cache et optimisation

- Clé de cache: MD5 du JSON sérialisé (toutes les données du formulaire)
- TTL du cache: 24 heures
- 3 formats en cache: `.docx`, `.odt`, `.pdf`
