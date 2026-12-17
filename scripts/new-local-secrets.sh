#!/bin/sh
set -eu

output_path=${1:-.env}
database_name=${2:-steamirl}
role_prefix=${3:-steamirl}

case "$database_name" in
  [a-z]*) ;;
  *) echo "Invalid database name." >&2; exit 1 ;;
esac
case "$database_name" in
  *[!a-z0-9_]*) echo "Invalid database name." >&2; exit 1 ;;
esac
case "$role_prefix" in
  [a-z]*) ;;
  *) echo "Invalid database role prefix." >&2; exit 1 ;;
esac
case "$role_prefix" in
  *[!a-z0-9_]*) echo "Invalid database role prefix." >&2; exit 1 ;;
esac
[ ${#database_name} -le 63 ] || { echo "Database name is too long." >&2; exit 1; }
[ ${#role_prefix} -le 40 ] || { echo "Database role prefix is too long." >&2; exit 1; }
[ ! -e "$output_path" ] || { echo "File already exists: $output_path. Existing passwords are never overwritten." >&2; exit 1; }

new_secret() {
  od -An -N32 -tx1 /dev/urandom | tr -d ' \n'
}

umask 077
temporary_path="${output_path}.tmp.$$"
trap 'rm -f "$temporary_path"' EXIT HUP INT TERM
{
  printf 'POSTGRES_DB=%s\n' "$database_name"
  printf 'POSTGRES_USER=steamirl_admin\n'
  printf 'DATABASE_ROLE_PREFIX=%s\n' "$role_prefix"
  printf '%s=%s\n' POSTGRES_PASSWORD "$(new_secret)"
  printf '%s=%s\n' MIGRATOR_PASSWORD "$(new_secret)"
  printf '%s=%s\n' APP_DATABASE_PASSWORD "$(new_secret)"
  printf '%s=%s\n' READER_PASSWORD "$(new_secret)"
  printf 'POSTGRES_PORT=55432\n'
  printf 'WEB_PORT=8088\n'
} > "$temporary_path"
mv "$temporary_path" "$output_path"
trap - EXIT HUP INT TERM
echo "Local secrets generated in $output_path. Values were not printed."
