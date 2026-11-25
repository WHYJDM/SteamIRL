#!/bin/sh
set -eu

: "${DATABASE_ADMIN_CONNECTION:?Set DATABASE_ADMIN_CONNECTION in Railway}"
: "${DATABASE_MIGRATOR_CONNECTION:?Set DATABASE_MIGRATOR_CONNECTION in Railway}"

ConnectionStrings__Database="$DATABASE_ADMIN_CONNECTION" \
  dotnet SteamIRL.Api.dll --bootstrap-database

ConnectionStrings__Database="$DATABASE_MIGRATOR_CONNECTION" \
  dotnet SteamIRL.Api.dll --migrate

ConnectionStrings__Database="$DATABASE_MIGRATOR_CONNECTION" \
  dotnet SteamIRL.Api.dll --grant-database-access
