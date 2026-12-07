# BEN AI Free Stack deployment

## Repository preservation
- Existing trading app, paper engine, PWA and deployment workflows are retained.
- New modules use separate `ben_*` D1 tables; no legacy tables are altered.
- Development branch: `feat/ben-ai-free-stack`; backup branch: `backup/pre-ben-ai-free-stack-2026-12-07`.

## Modules
- CRM B3/non-B3 lead capture.
- Affiliate draft storage only; no publish endpoint.
- Trading intent queue only; this module never calls an exchange.
- Video job drafts only; no render is triggered.
- Dashboard summary and audit log.

## Cloudflare setup
1. Create a D1 database named `ben-ai-data`.
2. Copy the real database ID into `worker/wrangler.toml` and uncomment the D1 binding named `BEN_DB`.
3. Apply migration: `npx wrangler d1 migrations apply ben-ai-data --remote` from `worker/`.
4. Set token: `npx wrangler secret put BEN_DASH_TOKEN`.
5. Keep `BEN_LIVE_TRADING_ENABLED=false`. Exchange secrets are not needed for this phase.
6. Deploy only after the D1 binding and secret are configured and reviewed.

## GitHub Pages
Existing Pages workflow deploys repository root. After the feature branch is reviewed and merged, dashboard URL: `https://3pitribahgiajaya.github.io/crypto/ben-ai.html`.

## Safety
- Existing legacy order route remains locked by `BEN_LIVE_TRADING_ENABLED=false`.
- Trade intents are stored as `PENDING_APPROVAL` only.
- Affiliate items remain `DRAFT`; no publication endpoint exists.
- Video items remain `DRAFT`; no render endpoint exists.
