# CONTEXT
Payment-sdk is library to use (pvit)[https://mypvit.pro], a Mobile Money (Airtel, Moov) and GIMAC payment aggregator for the CEMAC zone
Stack: TypeScript, Vitest
## Commands
- Install: `npm install`
- Test: `npm run tests`

## Architecture
- `src/types/`: Interfaces and types

## Workflow
- Commits: Conventional Commits (`feat`, `fix`, `docs`, `chore`, …)
- One commit per unit of work
- Branches must start with `borisaxel/`
- Never push to `master`, never use `--force`
- Before each push, check that `.env` and `.env.production` are listed in `.gitignore`
- Always add new environment variable in .env.example

## Limits
- Never read, edit or delete `.env`, `.env.local` and `.env.prod`
- Dependencies: always use the CLI (`npm i <package>`), never edit versions by hand