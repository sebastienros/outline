# Outline Aspire AppHost status

## Resources created

- `postgres`: Aspire PostgreSQL server resource
- `outlinedb`: Aspire PostgreSQL database resource used by Outline
- `redis`: Aspire Redis resource for the main app and collaboration
- `outline`: local-source JavaScript app resource that runs the checked-out Outline repo via `yarn dev:watch`

## What this AppHost achieves

- Runs Outline from the local repository source instead of a prebuilt app container.
- Uses first-class Aspire PostgreSQL and Redis resources.
- Injects Outline's required `DATABASE_URL`, `REDIS_URL`, and `REDIS_COLLABORATION_URL` from Aspire resource expressions instead of hard-coded connection values.
- Seeds `SECRET_KEY` and `UTILS_SECRET` into local user-secrets storage on first run and binds them through Aspire secret parameters, so no secret literals are committed to the repo.
- Derives `URL` and `COLLABORATION_URL` from the resolved Aspire `http` endpoint instead of hard-coded `localhost` strings.
- Uses local file storage under `apphost/.data/outline`.

## How to run

1. Install the Aspire CLI. For the dev channel used during validation:
   - `curl -sSL https://aspire.dev/install.sh | bash -s -- --quality dev`
2. Install the AppHost package dependencies:
   - `cd apphost`
   - `npm install`
3. From the `apphost` directory, start the application:
   - `aspire run`

Outline itself runs from the repository root with its existing `yarn dev:watch` script, so its normal root-level dependencies still need to be available.

## Verified outcome

- The checked-in TypeScript AppHost was verified to serve Outline successfully on `http://localhost:3010/` with HTTP 200.
- It preserves the same local-source, first-class PostgreSQL/Redis resource model as the earlier temporary harness.

## Remaining limitations

- Telemetry remains the main gap. Aspire's JavaScript hosting injects OTLP environment variables automatically, but Outline's checked-in tracer bootstrap is Datadog-oriented and only initializes `dd-trace` when `DD_API_KEY` is present. I did not find evidence that Outline consumes Aspire's OTLP settings directly today.
- The AppHost intentionally fixes the external Outline port to `3010` to avoid a known shared-machine conflict on `3000`.
