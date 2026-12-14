#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'USAGE'
Usage : scripts/export.sh CONTENEUR BASE [--config SOURCE.yml] [--output-dir DIR]

Exporte une base applicative en BSON compressé avec une somme SHA-256.
Le chemin du dossier publié est écrit sur la sortie standard.
USAGE
}

if [[ ${1:-} == --help || ${1:-} == -h ]]; then
  usage
  exit 0
fi
if [[ $# -lt 2 ]]; then
  usage >&2
  exit 2
fi

container=$1
database=$2
shift 2
case $database in
  [Aa][Dd][Mm][Ii][Nn]|[Cc][Oo][Nn][Ff][Ii][Gg]|[Ll][Oo][Cc][Aa][Ll])
    printf 'Erreur : choisir une base applicative.\n' >&2
    exit 1
    ;;
esac
if [[ ! $database =~ ^[A-Za-z0-9_-]{1,63}$ ]]; then
  printf 'Erreur : le nom de base doit contenir de 1 à 63 lettres ASCII, chiffres, tirets ou traits de soulignement.\n' >&2
  exit 1
fi

args=()
while [[ $# -gt 0 ]]; do
  case $1 in
    --config|--output-dir)
      if [[ $# -lt 2 || -z $2 || $2 == --* ]]; then
        printf 'Erreur : valeur manquante pour %s.\n' "$1" >&2
        exit 1
      fi
      args+=("$1" "$2")
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      printf 'Erreur : option inconnue : %s.\n' "$1" >&2
      exit 1
      ;;
  esac
done

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
exec "$script_dir/mongo-backup.sh" "$container" --database "$database" "${args[@]}"
