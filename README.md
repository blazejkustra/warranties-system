# warranties-system

My first React application, made for storing company warranties. Data and Google login run on [Convex](https://convex.dev).

![Example](public/images/presantation.gif)

## Development

```sh
yarn install
npx convex dev --once   # creates .env.local and pushes convex/ to your dev deployment
yarn dev-server
yarn test
```

Production builds (`yarn build`) always use the production Convex URL from `webpack.config.js`.

## Convex environment variables

| Name | Value |
| --- | --- |
| `SITE_URL` | Main address of the app |
| `EXTRA_SITE_URLS` | Other addresses allowed to log in, separated by commas |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth client |
| `JWT_PRIVATE_KEY`, `JWKS` | Convex Auth signing keys |

## Importing the Firebase export

```sh
node scripts/import-warranties.mjs <export.json> --deployment dev|prod
```

Running it again updates records in place and keeps anything edited or deleted in the app. `--overwrite` replaces those
changes with the export, `--prune` deletes imported records that are no longer in the export, and `--verify-only` only
compares. Never commit an export.

Old Firebase accounts are linked to a Google email, or left out of imports, with data stored in Convex:

```sh
npx convex run --deployment prod legacyOwners:setForEmail '{"email":"<email>","legacyOwners":["<firebase uid>"]}'
npx convex run --deployment prod legacyImport:setSkippedOwners '{"legacyOwners":["<firebase uid>"]}'
```
