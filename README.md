# Sitourisme (PACA-API)

Passerelle permettant d'importer automatiquement les données d'instances Geotrek vers le SIT Apidae. Consultez la [présentation aux rencontres Geotrek 2021](https://geotrek.ecrins-parcnational.fr/rencontres/2021/presentations/09-geotrek-apidae.pdf).

## Historique

Initialement financée par la [Région Sud](https://www.maregionsud.fr), dans le cadre du programme Alcotra PITEM Outdoor le développement a été conçu par [IDfr](https://www.idfr.net) et [MEDIACTEURS](https://mediacteurs.net) avec la participation du Parc national des Écrins.
Depuis 2023, le Parc national des Écrins a repris la gestion de la passerelle Sitourisme, avec un coup de pouce financier de la Région Sud, pour le compte de la communauté des utilisateurs de Geotrek. Le déploiement de la plateforme est actuellement financé par le Parc national des Écrins qui en a confié l’hébergement et la maintenance à l'[agence WebSenso](https://www.websenso.com). Elle synchronise quotidiennement plusieurs instances de Geotrek avec Apidae et elle déploie également des évolutions de la passerelle, financées par différents utilisateurs, voir [CHANGELOG.md](CHANGELOG.md).

## Déploiement mutualisé

Le Parc national des Écrins finance annuellement l’hébergement de la plateforme et sa maintenance de base. De son côté, l'[agence WebSenso](https://www.websenso.com) propose une solution clé-en-main pour effectuer la première connexion et synchroniser les données de votre Geotrek-admin vers Apidae. Leur équipe héberge la solution et le coût est mutualisé. Reportez-vous à la documentation PDF disponible sur https://github.com/GeotrekCE/Sitourisme/blob/main/2023-06-Passerelle-Geotrek-vers-Apidae-WebSenso.pdf.

# Installation de votre serveur

- Correspondance détaillée des champs : [MAPPING.md](MAPPING.md)
- Correspondance initiale des champs (2022, en partie caduque) : <https://geotrek.ecrins-parcnational.fr/ressources/technique/2022-04-Geotrek-Apidae-v2.pdf>

Afin de mettre en place la passerelle, il est nécessaire (voir PDF sur le Github) :
- côté Apidae : d'avoir un **projet en écriture**.
- côté Geotrek : de connaître les éléments suivants :
  - URL du flux API Geotrek
  - Pour chaque identifiant de structure Geotrek, fournir l'identifiant de l'ENT correspondant dans Apidae

## Développement

La branche 3.0 utilise Node.js 26 LTS, npm et MongoDB 9.0. Le front Angular et
le serveur partagent le même verrou npm. Depuis la racine du dépôt :

```sh
nvm install
nvm use
npm ci
docker compose up -d mongo
```

Le Compose fourni est réservé au développement. Il écoute sur `127.0.0.1:27017`
et crée un volume Docker nommé. Le serveur utilise par défaut la base
`paca-search-dev`. Pour s'exercer sur Apidae Cooking, créer
`config/env/development.js` depuis `config/env/example.js` et y renseigner
le projet et les accès de test. Ces fichiers locaux sont ignorés par Git.

En développement, lancer les deux commandes dans deux terminaux. Angular
écoute sur le port 4200 et relaie `/api` vers Express sur le port 3005.

```sh
npm run dev
npm run dev:frontend
```

Pour vérifier l'application complète servie par Express :

```sh
npm run lint
npm run build
MONGO_TEST_URI=mongodb://127.0.0.1:27017 npm test
```

Les tests d'intégration créent et suppriment leur propre base temporaire.
Utiliser un MongoDB de développement pour `MONGO_TEST_URI`.

## Déploiement

Pour un serveur Debian avec Docker, le [guide de déploiement Docker](docs/docker-deployment.md)
décrit les configurations distinctes pour le développement et la production,
ainsi que l'export depuis l'ancien conteneur MongoDB et la restauration des données.

Le build Angular est généré dans `frontend/dist/sitourisme/browser`.
Déployer ce répertoire avec le serveur et démarrer depuis la racine du dépôt.
Le front et l'API sont servis sur la même origine.

```sh
nvm install
nvm use
npm ci
npm run build
npm start
```

Créer ou reprendre `config/env/production.js` avec la configuration de
l'instance. Fournir l'URI de la base via `MONGO_URL` ou le champ `db`, et le
secret de session via `SESSION_SECRET` ou le champ `sessionSecret`. Conserver
la valeur du secret de session existante si elle est sûre et doit rester
valide pendant le déploiement. Le port par défaut est 3003. Avec un proxy
HTTPS, renseigner `trustProxy` selon la topologie, puis activer
`sessionCookieSecure` dans la configuration. Le serveur prend aussi en charge
le mode TLS direct existant (`secure: true`).

Les avatars téléversés sont stockés dans `var/profile-uploads` par défaut.
Sauvegarder ce répertoire séparément de la base MongoDB.
Définir `PROFILE_UPLOAD_DIR` vers un volume persistant si besoin. Les anciens
fichiers présents sous `modules/users/client/img/profile/uploads` continuent
d'être servis. Les copier dans le nouveau répertoire pour les garder en cas
de déploiement dans une copie neuve du dépôt.

Pour sauvegarder et mettre à niveau un MongoDB existant dans Docker, suivre
le [guide de migration MongoDB](scripts/mongo-upgrade.md), qui utilise
le [script de sauvegarde](scripts/mongo-backup.sh). Utiliser le Compose de
production et les volumes existants lors de la migration.

## Usage
L'import des données d'une instance X est effectué automatiquement toutes les nuits.

Pour les Treks via la commande :
```
$ curl "URL/api/products/import?instance=X&type=geotrek-api""
```

Pour les Events via la commande :
```
$ curl "URL/api/events/import?instance=X&type=geotrek-api""
```

### Nettoyage

Dans `config/configImport_GEOTREK.js` :

```js
2: {
  geotrekUrl: 'https://geotrek.nature-haute-savoie.fr/api/v2/',
  syncFull: false,
  syncFrom: '',
  cleanup: 'masking',
  cleanupPrio: 'structure',
  structures: {
```

| Paramètre | Effet |
|---|---|
| `cleanup: 'masking'` | Demande de masquage Apidae ; ligne Mongo conservée, même `specialIdSitra`. |
| `cleanup: 'deletion'` | Demande de suppression Apidae ; ligne Mongo supprimée physiquement sur accusé positif. |
| `cleanupPrio: 'instance'` | Le mode de l'instance s'impose ; les overrides de structures sont ignorés. |
| `cleanupPrio: 'structure'` | `production.cleanup` prévaut lorsqu'il est renseigné ; sinon héritage de l'instance. |

Sans `cleanupPrio`, la priorité est `structure`. Sans mode applicable, aucun nettoyage.

```bash
# Exécution produits, toutes les structures éligibles de l'instance 0.
GEOTREK_CLEANUP_TOKEN=$(NODE_ENV=production node -e "const c=require('./config/config.js'); process.stdout.write(c.cleanupToken)")

curl --fail-with-body --silent --show-error --request POST \
  -H "Authorization: Bearer ${GEOTREK_CLEANUP_TOKEN}" \
  'https://geotrek-apidae.websenso.dev/api/products/cleanup?instance=0&type=geotrek-api'
```