# Sauvegarder MongoDB et mettre à niveau le conteneur Docker

La cible est **MongoDB Community 9.0.8**, dernier correctif stable de la série 9.0 vérifié le 23 novembre 2026, avec l’image officielle `mongo:9.0.8`. Ce guide s’applique à un serveur MongoDB autonome et à un stockage persistant. Pour un replica set ou un cluster shardé, appliquer la procédure MongoDB propre à la topologie. [Correctifs MongoDB 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0/), [image Docker officielle](https://hub.docker.com/_/mongo), [procédures MongoDB 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0-upgrade-from-8.0/).

## 1. Identifier le conteneur, le volume et la version

Sur l’hôte Docker, relever le nom du conteneur, l’image exacte, les montages et, le cas échéant, le projet Compose. Le README historique indique MongoDB 4.4.6. Utiliser la version observée sur le serveur pour choisir le point de départ.

```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}'
MONGO_CONTAINER=nom_du_conteneur
MONGO_PORT=27017
MONGO_ADMIN=nom_du_compte_admin     # Valeur vide pour un serveur sans authentification.
MONGO_AUTH_DB=admin

docker inspect --format 'image={{.Config.Image}} id={{.Image}}' "$MONGO_CONTAINER"
SOURCE_IMAGE_ID=$(docker inspect --format '{{.Image}}' "$MONGO_CONTAINER")
SOURCE_IMAGE=$(docker image inspect --format '{{if .RepoDigests}}{{index .RepoDigests 0}}{{else}}{{.Id}}{{end}}' "$SOURCE_IMAGE_ID")
printf '%s\n' "$SOURCE_IMAGE"
docker inspect --format '{{range .Mounts}}{{println .Type .Name .Source .Destination}}{{end}}' "$MONGO_CONTAINER"
docker inspect --format 'projet={{index .Config.Labels "com.docker.compose.project"}} service={{index .Config.Labels "com.docker.compose.service"}}' "$MONGO_CONTAINER"

mongo_js() {
  local auth_args=()
  if [[ -n $MONGO_ADMIN ]]; then
    auth_args=(--username "$MONGO_ADMIN" --authenticationDatabase "$MONGO_AUTH_DB")
  fi
  docker exec -it "$MONGO_CONTAINER" sh -ec '
    if command -v mongosh >/dev/null; then exec mongosh "$@"; fi
    exec mongo "$@"
  ' sh --quiet --host 127.0.0.1 --port "$MONGO_PORT" "${auth_args[@]}" --eval "$1"
}

mongo_js '
  print("Version " + db.version());
  var admin = db.getSiblingDB("admin");
  printjson(admin.runCommand({getParameter: 1, featureCompatibilityVersion: 1}));
  var topology = admin.runCommand({hello: 1});
  if (!topology.ok) topology = admin.runCommand({isMaster: 1});
  printjson({replicaSet: topology.setName, router: topology.msg});
  printjson(admin.runCommand({getCmdLineOpts: 1}).parsed.storage);
'
```

Le shell demande le mot de passe si un nom de compte est fourni. Ajouter les options TLS à `mongo_js` si le serveur les exige. Un champ `replicaSet` défini ou un `router` égal à `isdbgrid` impose la procédure de la topologie correspondante. Relever `dbPath` et vérifier qu’il correspond au montage attendu. L’image `mongo` stocke par défaut les données dans `/data/db`. Sur x86-64, MongoDB 5.0 et les versions suivantes requièrent AVX. Vérifier aussi le noyau, l’espace libre et les images disponibles pour l’architecture du serveur. [Prérequis MongoDB](https://www.mongodb.com/docs/manual/administration/production-notes/).

## 2. Arrêter les écritures et créer les sauvegardes

Suspendre Sitourisme, ses tâches planifiées et tout autre écrivain. Sur un standalone, garder les écritures à l’arrêt pendant le dump. Pour un replica set, le script accepte `--oplog` lors d’un dump complet et la restauration correspondante utilise `--oplogReplay`. [Comportement de mongodump](https://www.mongodb.com/docs/database-tools/mongodump/mongodump-behavior/).

Si MongoDB demande une authentification, créer hors dépôt un fichier protégé par `umask 077`. Ouvrir ce fichier dans un éditeur avec `"${EDITOR:-vi}" "$TOOLS_CONFIG"`. Le compte de lecture doit avoir les droits de sauvegarde. L’URI ci-dessous est un modèle. Utiliser des caractères encodés pour les identifiants dans l’URI. Le script lit le YAML depuis l’hôte et le transmet temporairement au conteneur. Les arguments du processus contiennent uniquement le chemin du fichier temporaire. L’image officielle `mongo:4.4.6` fournit déjà `mongodump` 100.4.0 avec `--config`. Si votre image personnalisée fournit un outil antérieur à 100.3.0, installer des MongoDB Database Tools compatibles avec la version source dans l’image avant le dump. [Outils et compatibilité](https://www.mongodb.com/docs/database-tools/compatibility-and-installation/).

```bash
umask 077
TOOLS_CONFIG=$(mktemp)
```

```yaml
uri: "mongodb://utilisateur:mot_de_passe_encode@127.0.0.1:27017/?authSource=admin"
```

Produire une archive BSON comprimée de l’instance entière et vérifier sa somme. Adapter le répertoire de destination. Sans authentification, supprimer les deux arguments `--config "$TOOLS_CONFIG"`. Pour exporter uniquement une base, utiliser `--database NOM` et laisser le chemin de base vide dans l’URI. Pour une migration serveur, choisir le dump complet, qui inclut les utilisateurs et rôles gérés par MongoDB.

```bash
BACKUP=$(./scripts/mongo-backup.sh "$MONGO_CONTAINER" \
  --config "$TOOLS_CONFIG" --output-dir /srv/sauvegardes/sitourisme) &&
  (cd "$BACKUP" && sha256sum -c SHA256SUMS)
```

Conserver une copie protégée de l’archive et de sa somme hors hôte. Enregistrer aussi la référence `SOURCE_IMAGE` et les paramètres de déploiement. Pour une image locale sans digest de registre, conserver une copie transférable avec `docker image save -o mongo-origine.tar "$SOURCE_IMAGE_ID"` dans le répertoire de sauvegarde protégé. Pour pouvoir revenir à l’état exact du volume, faire un snapshot physique ou une copie à froid après l’arrêt propre de MongoDB. L’exemple suivant couvre un stockage monté sur `/data/db`, qu’il soit un volume nommé ou un bind mount. Adapter `DATA_DIR` d’après l’inventaire et sauvegarder séparément les autres montages de configuration nécessaires. `--volumes-from …:ro` monte la source en lecture seule et le nom de destination désigne un nouveau volume dédié à ce seul retour arrière.

```bash
DATA_DIR=/data/db
SNAPSHOT_VOLUME="sitourisme-mongo-avant-$(date -u +%Y%m%dT%H%M%SZ)-$$"
docker pull alpine:3.22 &&
docker volume create "$SNAPSHOT_VOLUME" &&
docker stop --time 120 "$MONGO_CONTAINER" &&
docker run --rm --network none --volumes-from "$MONGO_CONTAINER:ro" \
  --mount "type=volume,src=$SNAPSHOT_VOLUME,dst=/snapshot" alpine:3.22 \
  sh -ec 'set -o pipefail; cd "$1"; test -f WiredTiger; tar cpf - . | tar xpf - -C /snapshot; test -f /snapshot/WiredTiger' \
  sh "$DATA_DIR"
```

Si le dump ou le snapshot échoue, résoudre l’erreur avant le remplacement de l’image. Pour réduire la durée d’indisponibilité, faire d’abord la répétition suivante sur une sauvegarde antérieure et reprendre un dump et un snapshot à jour lors de la bascule.

## 3. Répéter la restauration et les montées de version

Sur un hôte de recette, restaurer l’archive sur la **même version majeure et le même FCV** que la source. Renseigner `SOURCE_IMAGE` d’après l’étape 1 sur l’hôte de recette. Utiliser les mêmes MongoDB Database Tools pour produire et restaurer l’archive. Le conteneur de recette ci-dessous est isolé du réseau et utilise un volume neuf avec un nom unique. [Compatibilité de mongorestore](https://www.mongodb.com/docs/database-tools/mongorestore/mongorestore-behavior-access-usage/).

```bash
REHEARSAL="sitourisme-mongo-recette-$(date -u +%Y%m%dT%H%M%SZ)-$$"
docker volume create "$REHEARSAL"
docker run -d --name "$REHEARSAL" --network none \
  --mount "type=volume,src=$REHEARSAL,dst=/data/db" "$SOURCE_IMAGE"
docker exec "$REHEARSAL" sh -ec '
  if command -v mongosh >/dev/null; then exec mongosh --quiet --eval "$1"; fi
  exec mongo --quiet --eval "$1"
' sh 'quit(db.runCommand({ping:1}).ok === 1 ? 0 : 1)'
```

Attendre que le ping réussisse. Si le serveur source utilisait un FCV différent du FCV initial de l’image, configurer ce même FCV sur le serveur de recette avant la restauration. Remplacer `SOURCE_FCV` par la valeur relevée à l’étape 1.

```bash
SOURCE_FCV=4.4
(
  MONGO_CONTAINER=$REHEARSAL
  MONGO_ADMIN=
  mongo_js "
    var admin = db.getSiblingDB('admin');
    var desired = '$SOURCE_FCV';
    var current = admin.runCommand({getParameter: 1, featureCompatibilityVersion: 1});
    if (!current.ok) { printjson(current); quit(1); }
    if (current.featureCompatibilityVersion.version !== desired) {
      var options = {setFeatureCompatibilityVersion: desired};
      if (parseInt(db.version(), 10) >= 7) options.confirm = true;
      var result = admin.runCommand(options);
      if (!result.ok) { printjson(result); quit(1); }
    }
    printjson(admin.runCommand({getParameter: 1, featureCompatibilityVersion: 1}));
  "
) &&
docker exec -i "$REHEARSAL" mongorestore --gzip --archive --stopOnError < "$BACKUP/dump.archive.gz"
```

Vérifier les nombres de documents et les index de chaque collection métier, et les rôles et comptes après mise en place de l’authentification de recette. Pour répéter chaque étape qui suit dans ce conteneur, exécuter `docker stop --time 120 "$REHEARSAL"`, puis `docker rm -v "$REHEARSAL"`, puis la commande `docker run` de recette avec l’image de l’étape et **le même volume nommé**. Mettre `MONGO_CONTAINER=$REHEARSAL` et `MONGO_ADMIN=` pour exécuter `mongo_js` dans ce conteneur sans authentification. Quand il est temps de migrer la production, rétablir les variables de production.

## 4. Mettre à niveau sans sauter de version

Utiliser la dernière révision de chaque série intermédiaire. Les anciennes séries hors support servent uniquement de paliers. Avec une source 4.4, appliquer **4.4 → 5.0 → 6.0 → 7.0 → 8.0 → 9.0.8**. Avec une source 8.0, il existe une migration directe vers 9.0.8. Avec une source 8.3, suivre le guide 8.3 → 9.0. [4.4 vers 5.0](https://github.com/mongodb/docs/blob/v5.0/source/release-notes/5.0-upgrade-standalone.txt), [5.0 vers 6.0](https://github.com/mongodb/docs/blob/v6.0/source/release-notes/6.0-upgrade-standalone.txt), [6.0 vers 7.0](https://www.mongodb.com/docs/v7.0/release-notes/7.0-upgrade-standalone/), [7.0 vers 8.0](https://www.mongodb.com/docs/manual/release-notes/8.0-upgrade-standalone/), [8.0 vers 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0-upgrade-from-8.0-standalone/), [8.3 vers 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0-upgrade-standalone/).

La répétition Docker a validé ces révisions sur un volume isolé. Résoudre et consigner le digest de chaque image avant la fenêtre de maintenance. Exécuter uniquement les téléchargements nécessaires à votre chemin.

```bash
resolve_image() {
  docker pull "$1" >&2 && docker image inspect --format '{{index .RepoDigests 0}}' "$1"
}
IMAGE_44=$(resolve_image mongo:4.4.30)
IMAGE_50=$(resolve_image mongo:5.0.33)
IMAGE_60=$(resolve_image mongo:6.0.28)
IMAGE_70=$(resolve_image mongo:7.0.48)
IMAGE_80=$(resolve_image mongo:8.0.38)
IMAGE_90=$(resolve_image mongo:9.0.8)
```

### Remplacer l’image du service

**Docker Compose.** Utiliser le fichier **du déploiement** qui monte déjà les données et ses éventuels overrides. La commande Compose doit cibler le projet indiqué par `docker inspect`. Définir `MONGO_SERVICE` avec le nom réel du service. Le conteneur est recréé avec la même configuration et le même montage. Utiliser `stop` et `up` pour conserver les volumes. `docker compose down -v` les supprime.

```bash
COMPOSE=(docker compose --project-name nom_du_projet -f /chemin/vers/compose.yml)
MONGO_SERVICE=mongo
OVERRIDE_DIR=$(mktemp -d)
MONGO_OVERRIDE="$OVERRIDE_DIR/mongo-migration.yml"

replace_mongo_image() {
  cat > "$MONGO_OVERRIDE" <<YAML
services:
  $MONGO_SERVICE:
    image: $1
YAML
  "${COMPOSE[@]}" -f "$MONGO_OVERRIDE" stop --timeout 120 "$MONGO_SERVICE" &&
    "${COMPOSE[@]}" -f "$MONGO_OVERRIDE" up -d --no-deps --force-recreate "$MONGO_SERVICE" &&
    MONGO_CONTAINER=$("${COMPOSE[@]}" -f "$MONGO_OVERRIDE" ps -q "$MONGO_SERVICE")
}
```

**Commande Docker seule.** Reprendre la commande `docker run` du déploiement avec les mêmes montages, options `mongod`, règles réseau, paramètres d’authentification et restart policy. Pour chaque étape, arrêter le conteneur, le renommer pour garder sa configuration à disposition et le recréer avec la nouvelle image. Par exemple, pour une installation dont le volume nommé et le réseau correspondent à ces paramètres :

```bash
NEXT_IMAGE=$IMAGE_50
MONGO_VOLUME=nom_du_volume_existant
MONGO_NETWORK=nom_du_reseau_existant
docker stop --time 120 "$MONGO_CONTAINER" &&
docker rename "$MONGO_CONTAINER" "$MONGO_CONTAINER-avant-$(date -u +%Y%m%dT%H%M%SZ)" &&
docker run -d --name "$MONGO_CONTAINER" --restart unless-stopped \
  --network "$MONGO_NETWORK" --mount "type=volume,src=$MONGO_VOLUME,dst=/data/db" \
  "$NEXT_IMAGE" --auth
```

Adapter ce modèle à la configuration observée, notamment si le client se connecte via un port publié ou utilise TLS. Garder l’ancien conteneur arrêté afin d’éviter que deux processus utilisent le même volume.

### Contrôler la version et modifier le FCV

Appliquer d’abord le correctif de la série de départ si nécessaire. Par exemple, utiliser `replace_mongo_image "$IMAGE_44"` pour amener une instance 4.4.6 au dernier correctif 4.4. Confirmer que le FCV vaut `4.4` avant de passer à 5.0.

Pour **chaque** palier du tableau, exécuter la commande de remplacement, attendre que MongoDB réponde et vérifier le montage, la version binaire, le FCV précédent et la présence des données. Les binaires de la nouvelle série démarrent avec le FCV de la série précédente. Après les vérifications, activer le FCV du palier et le contrôler à nouveau. Vérifier que la réponse contient `ok: 1` et que `featureCompatibilityVersion` contient seulement la version attendue. Un `targetVersion` persistant indique une transition en cours qu’il faut terminer avant de continuer.

| Binaire de départ et FCV requis | Remplacement Compose | Commande après démarrage et validation |
|---|---|---|
| 4.4.x avec FCV 4.4 | `replace_mongo_image "$IMAGE_50"` | `mongo_js 'printjson(db.adminCommand({setFeatureCompatibilityVersion:"5.0"}))'` |
| 5.0.x avec FCV 5.0 | `replace_mongo_image "$IMAGE_60"` | `mongo_js 'printjson(db.adminCommand({setFeatureCompatibilityVersion:"6.0"}))'` |
| 6.0.x avec FCV 6.0 | `replace_mongo_image "$IMAGE_70"` | `mongo_js 'printjson(db.adminCommand({setFeatureCompatibilityVersion:"7.0",confirm:true}))'` |
| 7.0.x avec FCV 7.0 | `replace_mongo_image "$IMAGE_80"` | `mongo_js 'printjson(db.adminCommand({setFeatureCompatibilityVersion:"8.0",confirm:true}))'` |
| 8.0.x avec FCV 8.0, ou 8.3.x avec FCV 8.3 | `replace_mongo_image "$IMAGE_90"` | `mongo_js 'printjson(db.adminCommand({setFeatureCompatibilityVersion:"9.0",confirm:true}))'` après la période de validation. |

```bash
docker inspect --format '{{range .Mounts}}{{println .Type .Name .Source .Destination}}{{end}}' "$MONGO_CONTAINER"
docker logs --tail 100 "$MONGO_CONTAINER"
mongo_js '
  print("Version " + db.version());
  printjson(db.adminCommand({getParameter: 1, featureCompatibilityVersion: 1}));
'
```

Vérifier les changements de compatibilité de chaque version avant d’activer son FCV. Pour le dernier palier, MongoDB recommande une période de validation avec les binaires 9.0 et le FCV précédent. Enregistrer l’image ou son digest dans la configuration permanente du déploiement avant de supprimer l’override. [Changements de compatibilité 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0-compatibility/), [documentation du FCV](https://www.mongodb.com/docs/manual/reference/command/setfeaturecompatibilityversion/).

## 5. Valider et prévoir le retour arrière

Déployer Sitourisme 3.0.0, vérifier qu’il utilise la bonne base, tester la connexion et les sessions, les listes, les index et l’intégrité des documents. Faire les vérifications métier Geotrek/Apidae dans la configuration de recette pour éviter de publier des données de test. Réactiver les tâches planifiées une fois la validation terminée. Sauvegarder à nouveau après activation du FCV 9.0.

Si le serveur ou l’application échoue, arrêter les écritures. Pour revenir au point de sauvegarde, remettre l’image d’origine et les paramètres d’origine sur **un nouveau volume restauré**. Pour restaurer le snapshot physique dans un nouveau volume :

```bash
ROLLBACK_VOLUME="sitourisme-mongo-retour-$(date -u +%Y%m%dT%H%M%SZ)-$$"
docker volume create "$ROLLBACK_VOLUME" &&
docker run --rm --network none \
  --mount "type=volume,src=$SNAPSHOT_VOLUME,dst=/source,readonly" \
  --mount "type=volume,src=$ROLLBACK_VOLUME,dst=/destination" alpine:3.22 \
  sh -ec 'set -o pipefail; cd /source; test -f WiredTiger; tar cpf - . | tar xpf - -C /destination'
```

Démarrer ensuite l’image d’origine avec ce volume et les paramètres réseau et d’authentification d’origine. Avec Docker Compose, l’override suivant associe le volume restauré au `dbPath` vérifié :

```bash
ROLLBACK_OVERRIDE="$OVERRIDE_DIR/mongo-retour.yml"
cat > "$ROLLBACK_OVERRIDE" <<YAML
services:
  $MONGO_SERVICE:
    image: $SOURCE_IMAGE
    volumes:
      - sitourisme_mongo_restored:$DATA_DIR
volumes:
  sitourisme_mongo_restored:
    external: true
    name: $ROLLBACK_VOLUME
YAML
"${COMPOSE[@]}" -f "$MONGO_OVERRIDE" stop --timeout 120 "$MONGO_SERVICE" &&
"${COMPOSE[@]}" -f "$ROLLBACK_OVERRIDE" up -d --no-deps --force-recreate "$MONGO_SERVICE" &&
MONGO_CONTAINER=$("${COMPOSE[@]}" -f "$ROLLBACK_OVERRIDE" ps -q "$MONGO_SERVICE")
```

Si seul le dump logique est disponible, suivre l’étape 3 avec l’image de départ et un volume neuf. Valider avant de reconnecter l’application. Une restauration à ce point écarte les écritures effectuées depuis la sauvegarde. Garder le volume ayant échoué pour le diagnostic. Si vous envisagez de revenir directement de 9.0 à 8.0 sans restauration, suivre la procédure officielle de déclassement et ses prérequis FCV. Changer seulement le tag sur un volume déjà migré peut rendre la base indisponible. [Retour de 9.0 vers 8.0](https://www.mongodb.com/docs/manual/release-notes/9.0-downgrade-to-8.0-standalone/).
