#!/usr/bin/env bash
# Restaure une base applicative dans un conteneur MongoDB Docker.
set -euo pipefail

usage() {
  cat <<'USAGE'
Usage : scripts/import.sh CONTENEUR DOSSIER_EXPORT BASE_SOURCE [options]

  --target-database NOM   Nom de la base cible. Par défaut, BASE_SOURCE.
  --config FICHIER         YAML local contenant uniquement l'URI du serveur cible.
  -h, --help               Afficher cette aide.

L'archive doit provenir d'un export de la base seule, et la base cible doit être
vide, sans collection ni vue. Suspendre l'application et les tâches planifiées.
Avec authentification, utiliser les identifiants du serveur cible dans un fichier
privé avec une ligne uri: "mongodb://utilisateur:mot_de_passe_encode@127.0.0.1:27017/?authSource=admin"

Consulter scripts/mongo-upgrade.md pour la compatibilité MongoDB et le FCV.
USAGE
}

fail() {
  printf 'Erreur : %s\n' "$*" >&2
  exit 1
}

validate_database() {
  local database=$1
  [[ $database =~ ^[A-Za-z0-9_-]{1,63}$ ]] ||
    fail "Le nom de base doit contenir de 1 à 63 lettres ASCII, chiffres, tirets ou traits de soulignement."
  case $database in
    [Aa][Dd][Mm][Ii][Nn]|[Cc][Oo][Nn][Ff][Ii][Gg]|[Ll][Oo][Cc][Aa][Ll])
      fail "Choisir une base applicative."
      ;;
  esac
}

if [[ ${1:-} == --help || ${1:-} == -h ]]; then
  usage
  exit 0
fi
if [[ $# -lt 3 ]]; then
  usage >&2
  exit 2
fi

container=$1
bundle=$2
source_database=$3
target_database=$source_database
config=
shift 3

while [[ $# -gt 0 ]]; do
  case $1 in
    --config|--target-database)
      [[ $# -ge 2 && -n $2 && $2 != --* ]] || fail "Valeur manquante pour $1."
      case $1 in
        --config) config=$2 ;;
        --target-database) target_database=$2 ;;
      esac
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *) fail "Option inconnue : $1." ;;
  esac
done

[[ $container =~ ^[[:alnum:]][[:alnum:]_.-]*$ ]] || fail "Nom de conteneur Docker invalide."
validate_database "$source_database"
validate_database "$target_database"

archive="$bundle/dump.archive.gz"
manifest="$bundle/SHA256SUMS"
metadata="$bundle/informations.txt"
[[ -f $archive && -r $archive && -s $archive && -f $manifest && -r $manifest && -f $metadata && -r $metadata ]] ||
  fail "Le dossier doit contenir dump.archive.gz, SHA256SUMS et informations.txt."
grep -Fxq "Base : $source_database" "$metadata" ||
  fail "La sauvegarde doit porter uniquement sur la base source $source_database."

if [[ -n $config && ( ! -f $config || ! -r $config || ! -s $config ) ]]; then
  fail "Le fichier YAML doit être un fichier ordinaire, lisible et non vide."
fi
command -v docker >/dev/null || fail "Docker est introuvable."
if command -v sha256sum >/dev/null; then
  checksum=(sha256sum)
elif command -v shasum >/dev/null; then
  checksum=(shasum -a 256)
else
  fail "Installer sha256sum ou shasum."
fi
read -r expected filename < "$manifest" || fail "Le manifeste SHA-256 est invalide."
[[ $expected =~ ^[0-9a-f]{64}$ && $filename == dump.archive.gz ]] ||
  fail "Le manifeste SHA-256 de dump.archive.gz est invalide."
actual=$("${checksum[@]}" < "$archive")
[[ ${actual%% *} == "$expected" ]] || fail "La somme SHA-256 de l'archive est incorrecte."

container_id=$(docker container inspect --format '{{if .State.Running}}{{.Id}}{{end}}' "$container")
[[ -n $container_id ]] || fail "Le conteneur $container est arrêté."
docker exec "$container_id" mongorestore --version >/dev/null ||
  fail "mongorestore doit être disponible dans le conteneur."

# Le verrou couvre deux imports par ce script vers la même base de ce conteneur.
lock_dir="/tmp/sitourisme-import-$target_database"
docker exec "$container_id" sh -ec 'umask 077; mkdir "$1"' sh "$lock_dir" ||
  fail "Impossible de créer $lock_dir dans le conteneur. Un import est peut-être en cours."
cleanup() {
  docker exec "$container_id" sh -c 'rm -f -- "$1/tools.yml"; rmdir -- "$1"' sh "$lock_dir" >/dev/null 2>&1 || :
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

restore_args=(--archive --gzip --stopOnError --nsInclude "$source_database.*")
if [[ $target_database != "$source_database" ]]; then
  restore_args+=(--nsFrom "$source_database.*" --nsTo "$target_database.*")
fi
container_config=
if [[ -n $config ]]; then
  container_config="$lock_dir/tools.yml"
  docker exec -i "$container_id" sh -ec 'umask 077; cat > "$1"' sh "$container_config" < "$config"
  restore_args+=(--config "$container_config")
else
  restore_args+=(--host 127.0.0.1)
fi

# Vérifier que le compte cible a le droit de lister toutes ses collections.
check_collections=$(cat <<'JS'
function readConnectUri(path) {
  if (!path) return 'mongodb://127.0.0.1:27017';
  var configText = typeof require === 'function' ? require('fs').readFileSync(path, 'utf8') : cat(path);
  var uriLine = configText.match(/^uri:[\t ]+"([^"\r\n]+)"[\t ]*\r?\n?$/);
  if (!uriLine || !/^mongodb:\/\/(?:[^\s\/@?#]+@)?(?:127\.0\.0\.1|localhost)(?::[0-9]+)?\/(?:\?[^\s#]*)?$/.test(uriLine[1])) quit(2);
  return uriLine[1];
}

try {
  var target = new Mongo(readConnectUri(configPath)).getDB(importTarget);
  var result = target.runCommand({ listCollections: 1, nameOnly: true, cursor: { batchSize: 1 } });
  if (!result.ok) quit(3);
  var hasCollections = result.cursor.firstBatch.length > 0;
  if (mode === 'before' && hasCollections) quit(4);
  if (mode === 'after' && !hasCollections) quit(5);
} catch (error) {
  quit(3);
}
JS
)

check_target() {
  local status
  # Le shell Mongo peut afficher la valeur d'une expression évaluée.
  # Seul le code de retour est utilisé ici.
  docker exec "$container_id" sh -ec '
    if command -v mongosh >/dev/null; then exec mongosh "$@"; fi
    exec mongo "$@"
  ' sh --quiet --nodb --eval "
    var importTarget = '$target_database';
    var configPath = '$container_config';
    var mode = '$1';
    $check_collections
  " >/dev/null 2>&1 && return 0

  status=$?
  case $status in
    2) printf '%s\n' "YAML cible invalide. Fournir une seule URI entre guillemets, sur localhost ou 127.0.0.1, avec chemin de base vide." >&2 ;;
    4) printf '%s\n' "La base cible contient déjà une collection ou une vue." >&2 ;;
    5) printf '%s\n' "Aucune collection importée." >&2 ;;
    *) printf '%s\n' "Contrôle de la base impossible. Vérifier le shell MongoDB, les identifiants et les droits listCollections." >&2 ;;
  esac
  return "$status"
}

check_target before || fail "La cible doit être accessible et vide."

docker exec -i "$container_id" mongorestore "${restore_args[@]}" < "$archive" ||
  fail "Restauration interrompue. Examiner la cible et recommencer sur une base vide."
check_target after || fail "Aucune collection restaurée pour la base $source_database, ou contrôle final impossible."
printf 'Base %s restaurée dans %s (%s).\n' "$source_database" "$target_database" "$container"
