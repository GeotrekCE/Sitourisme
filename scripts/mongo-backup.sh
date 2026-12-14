#!/usr/bin/env bash
# Sauvegarde logique MongoDB depuis un conteneur Docker en cours d'exécution.
set -euo pipefail
umask 077

usage() {
  cat <<'USAGE'
Usage : scripts/mongo-backup.sh CONTENEUR [options]

  --database NOM     Sauvegarder une seule base. Par défaut, sauvegarder l'instance.
  --output-dir DIR   Écrire les sauvegardes dans DIR. Par défaut, ./mongo-backups.
  --config FICHIER   Fichier YAML local pour l'URI et l'authentification mongodump.
  --oplog            Capturer l'oplog lors d'un dump complet d'un replica set.
  -h, --help         Afficher cette aide.

Le chemin du dossier publié est écrit sur la sortie standard. Voir mongo-upgrade.md.
USAGE
}

fail() {
  printf 'Erreur : %s\n' "$*" >&2
  exit 1
}

if [[ ${1:-} == -h || ${1:-} == --help ]]; then
  usage
  exit 0
fi
if [[ $# -eq 0 ]]; then
  usage >&2
  exit 2
fi

container=$1
shift
[[ $container =~ ^[[:alnum:]][[:alnum:]_.-]*$ ]] || fail "Nom de conteneur Docker invalide."

output_dir=./mongo-backups
database=
config=
oplog=false
while [[ $# -gt 0 ]]; do
  case $1 in
    --database|--output-dir|--config)
      [[ $# -ge 2 && -n $2 && $2 != --* ]] || fail "Valeur manquante pour $1."
      case $1 in
        --database) database=$2 ;;
        --output-dir) output_dir=$2 ;;
        --config) config=$2 ;;
      esac
      shift 2
      ;;
    --oplog)
      oplog=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *) fail "Option inconnue : $1." ;;
  esac
done

if [[ $oplog == true && -n $database ]]; then
  fail "--oplog nécessite une sauvegarde de toute l'instance."
fi
if [[ -n $config && ( ! -f $config || ! -r $config || ! -s $config ) ]]; then
  fail "Le fichier YAML doit être un fichier ordinaire, lisible et non vide."
fi
command -v docker >/dev/null || fail "Docker est introuvable."
command -v gzip >/dev/null || fail "gzip est introuvable."
if command -v sha256sum >/dev/null; then
  checksum=(sha256sum)
elif command -v shasum >/dev/null; then
  checksum=(shasum -a 256)
else
  fail "Installer sha256sum ou shasum."
fi

running=$(docker container inspect --format '{{.State.Running}}' "$container")
[[ $running == true ]] || fail "Le conteneur $container est arrêté."
image=$(docker container inspect --format '{{.Config.Image}} ({{.Image}})' "$container")
tool_version=$(docker exec "$container" mongodump --version) ||
  fail "mongodump doit être disponible dans le conteneur."

mkdir -p -- "$output_dir"
output_dir=$(cd -- "$output_dir" && pwd -P)
prefix="mongo-${container}-$(date -u +%Y%m%dT%H%M%SZ)"
staging=$(mktemp -d "$output_dir/.${prefix}.XXXXXXXX")
published="$output_dir/${staging##*/.}"
cleanup() {
  if [[ -n $staging ]]; then
    rm -rf -- "$staging"
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

dump_args=(--archive --gzip)
if [[ -n $database ]]; then
  dump_args+=(--db "$database")
fi
if [[ $oplog == true ]]; then
  dump_args+=(--oplog)
fi

if [[ -n $config ]]; then
  # Transmettre le YAML sur stdin pour garder le mot de passe hors des arguments.
  docker exec -i "$container" sh -ec '
    umask 077
    config=$(mktemp)
    trap '\''rm -f -- "$config"'\'' EXIT
    trap '\''exit 130'\'' INT
    trap '\''exit 143'\'' TERM
    cat > "$config"
    mongodump --config "$config" "$@"
  ' sh "${dump_args[@]}" < "$config" > "$staging/dump.archive.gz"
else
  docker exec "$container" mongodump "${dump_args[@]}" > "$staging/dump.archive.gz"
fi

[[ -s $staging/dump.archive.gz ]] || fail "L'archive est vide."
gzip -t -- "$staging/dump.archive.gz"
(
  cd -- "$staging"
  "${checksum[@]}" dump.archive.gz > SHA256SUMS
  printf 'Conteneur : %s\nImage : %s\nBase : %s\nOplog : %s\nDate UTC : %s\n%s\n' \
    "$container" "$image" "${database:-toute l’instance}" "$oplog" \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$tool_version" > informations.txt
)
[[ ! -e $published && ! -L $published ]] || fail "Le dossier de sauvegarde existe déjà."
mv -- "$staging" "$published"
staging=
printf '%s\n' "$published"
