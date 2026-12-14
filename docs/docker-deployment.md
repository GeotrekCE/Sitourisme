# Deploy Sitourisme 3.0.0 with Docker

## Configure development and production

Install Docker Engine and its Compose plugin. Run the commands from the
root of the `3.0.0` checkout on the Debian server. Both deployments build
the same image and serve the compiled Angular UI on the same origin as the
API. Development uses the development application settings, including
your Apidae Cooking configuration.

| Setting | Development | Production |
|---|---|---|
| Compose file | `compose.development.yml` | `compose.production.yml` |
| Compose env file | `.env.docker.development` | `.env.docker.production` |
| JS configuration mounted at startup | `config/env/development.js` | `config/env/production.js` |
| Default project | `sitourisme-development` | `sitourisme-production` |
| Default MongoDB database | `sitourisme_dev` | `sitourisme_prod` |
| Default port published to the host | `3005` | `3003` |

Place the completed JS files at the paths above or set
`SITOURISME_CONFIG_FILE` to the path for each deployment. The selected file
must be readable by the Node process in the container. Both deployments
keep their own Docker network and named data and avatar volumes. Keep
the environment files and API credentials out of Git.

Create the two Compose env files with separate secrets. Set `MONGO_DB` to
the intended database and generate separate `MONGO_ADMIN_PASSWORD` and
`MONGO_APP_PASSWORD` values for each environment. Use
`SESSION_SECRET` or set `sessionSecret` in the JS file for production.
Use `openssl rand -hex 32` to generate values for a fresh deployment.
For example, use the following in `.env.docker.development` if your
`development.js` explicitly sets `port: 4105`. Replace the placeholders
with generated values, and keep the file permissions restricted.

```dotenv
MONGO_DB=sitourisme_dev
MONGO_ADMIN_PASSWORD=REPLACE_WITH_A_RANDOM_VALUE
MONGO_APP_PASSWORD=REPLACE_WITH_A_DIFFERENT_RANDOM_VALUE
APP_PORT=4105
PUBLISHED_PORT=3005
```

- **Database.** When using the bundled MongoDB, set `db` in each JS file to
  `mongodb://sitourisme:APP_PASSWORD@mongo:27017/DB_NAME?authSource=DB_NAME`.
  Replace `DB_NAME` with that environment's `MONGO_DB`. The Docker service
  hostname is `mongo`. Inside the app container, `localhost` is the app
  container itself. Set `MONGO_URL` explicitly if you want to override the
  value loaded from the JS file.
- **Ports.** Set `APP_PORT` to the API port from your JS file, or use
  `3003` when the JS file omits `port`. Set `PUBLISHED_PORT` to the
  loopback port the host proxy or SSH tunnel should use. For example, a
  development JS file with `port: 4105` can use `APP_PORT=4105` and
  `PUBLISHED_PORT=3005`. The entrypoint verifies the internal port before
  starting the app.
- **HTTPS.** On production behind a proxy, use `secure: false`,
  `trustProxy: 1` for one trusted proxy hop, and
  `sessionCookieSecure: true` in the JS file. Use the optional `https`
  profile to run Caddy. Set `SITOURISME_HOST` and `CADDY_PASSWORD_HASH`,
  point DNS at the host, and make ports 80 and 443 reachable. The
  default Caddy username is `operator`. If using your own proxy, route it
  to the chosen loopback port and restrict access to your operators.

```bash
docker compose --env-file .env.docker.development -f compose.development.yml up -d --build
docker compose --env-file .env.docker.production -f compose.production.yml up -d --build
```

To include Caddy, add `--profile https` before `up` on the production
command. Add the hostname to `.env.docker.production` and append a Caddy
password hash with these Bash commands. The single quotes keep the
dollar signs in the hash from being expanded by Compose.

```bash
(
  set -euo pipefail
  read -rsp 'Caddy password for operator: ' caddy_password
  printf '\n'
  test -n "$caddy_password"
  caddy_hash=$(printf '%s\n' "$caddy_password" |
    docker run --rm -i caddy:2-alpine caddy hash-password)
  printf "CADDY_PASSWORD_HASH='%s'\n" "$caddy_hash" >> .env.docker.production
)
```

If you are migrating production data, start the app only after completing
the restore below.

## Move the existing MongoDB application database

Use the production database name from the path in the current MongoDB URI.
The Node driver uses that path to select a database. Record the MongoDB
server version and feature compatibility version (FCV) using the
[Docker upgrade guide](../scripts/mongo-upgrade.md#1-identifier-le-conteneur-le-volume-et-la-version).

### Export on the current production server

Pause Sitourisme and scheduled imports during the export to minimize
changes to the database while the dump runs. Leave the MongoDB container running.
Copy `scripts/export.sh` and `scripts/mongo-backup.sh` from branch `3.0.0`
to the same directory on the old host. These scripts run the Database Tools
from the MongoDB container and work independently of the Sitourisme or
Node.js version on that host.

For an authenticated MongoDB, create a private YAML file on the host with
the dump connection. Use the address reachable inside the MongoDB container
and leave the database path empty. Encode special characters in the
credentials for a MongoDB URI.

```yaml
uri: "mongodb://BACKUP_USER:ENCODED_PASSWORD@127.0.0.1:27017/?authSource=admin"
```

```bash
SOURCE_MONGO_CONTAINER=your-old-mongo-container
SOURCE_DB=your-production-db
EXPORT=$(./scripts/export.sh "$SOURCE_MONGO_CONTAINER" "$SOURCE_DB" \
  --config /secure/source-mongo.yml --output-dir /srv/sitourisme-backups)
(cd "$EXPORT" && sha256sum -c SHA256SUMS)
```

Omit `--config` for an unauthenticated MongoDB on the container's default
port. Transfer the **entire export directory** to the new host over a
secure channel. It contains the compressed BSON archive, its checksum and
the database and tools metadata. Keep a protected copy for rollback.

The application database archive includes the collections, BSON types,
indexes and application accounts from that database. Create MongoDB server
users and roles on the destination separately. Use
[`scripts/mongo-backup.sh`](../scripts/mongo-backup.sh) without a database
filter if you also need a full instance backup for rollback. Copy avatar
files separately if the old installation has uploads.

### Match MongoDB versions before restoring

If the source is already on the same MongoDB major version as the
destination, or on the same FCV, restore the archive to the destination
using the same Database Tools release as the export. The official
`mongo:9.0.8` image used by the deployment includes both tools.

For a MongoDB 4.4 source and a MongoDB 9.0 destination, use an isolated
container matching the source version and FCV. Restore the original
archive there. Upgrade the temporary volume through **4.4 → 5.0 → 6.0 →
7.0 → 8.0 → 9.0**, following the [tested Docker upgrade
sequence](../scripts/mongo-upgrade.md#4-mettre-à-niveau-sans-sauter-de-version).
Export again from the temporary 9.0 container, then use that archive for the
new 9.0 deployment. MongoDB's archive and metadata format requires the
matching-version or matching-FCV procedure. [MongoDB restore
compatibility](https://www.mongodb.com/docs/database-tools/mongorestore/mongorestore-behavior-access-usage/#restore-to-matching-server-version)

### Restore into the new production container

Start only the destination MongoDB service. Keep the app and any scheduled
jobs stopped while loading data. Use a destination account with restore
permissions and put its connection in a separate private YAML file.
For the Compose MongoDB admin user, the authentication database is
`admin`.

```yaml
uri: "mongodb://admin:ENCODED_DESTINATION_PASSWORD@127.0.0.1:27017/?authSource=admin"
```

```bash
docker compose --env-file .env.docker.production -f compose.production.yml up -d --wait mongo
DEST_MONGO_CONTAINER=$(docker compose --env-file .env.docker.production -f compose.production.yml ps -q mongo)
EXPORT=/srv/sitourisme-backups/the-transferred-export-directory
SOURCE_DB=your-production-db
TARGET_DB=your-production-db
./scripts/import.sh "$DEST_MONGO_CONTAINER" "$EXPORT" "$SOURCE_DB" \
  --target-database "$TARGET_DB" --config /secure/destination-mongo.yml
```

Use the same database name in the destination app URI and Compose settings.
Set a different `TARGET_DB` only when you also change the destination app
configuration to use that name. The import checks the archive checksum
and requires an empty destination. If a restore fails partway, keep the
original export and repeat on a fresh database or a new destination volume.

Compare document counts and indexes, start Sitourisme and check sign-in
and the products and events lists. Configure Apidae credentials on the new
host and validate with Apidae Cooking before re-enabling the live tasks.
