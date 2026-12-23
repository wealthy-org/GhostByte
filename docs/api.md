# API reference

All endpoints are served under `/api`. Errors return `{ "error": "message" }`. Request bodies are limited to 8 KB.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/chains` | Supported networks |
| GET | `/api/tokens/:chainId/:address` | Basic token data |
| POST | `/api/scans` | Scan a contract: `address`, optional `blockNumber`. `warnings` lists observations outside the score |
| GET | `/api/scans/:id` | Fetch a report (permanent with `DATABASE_URL`) |
| GET | `/api/status` | Database state: `connected`, `not configured` or `error`. `?check=1` also checks the RPC and explorer, and answers 503 on any failure |
| GET | `/api/alerts/config` | Whether Telegram alerts are set up |
| GET | `/api/alerts/me` | Link state and watchlist (wallet session) |
| POST | `/api/alerts/link`, `/api/alerts/link/confirm`, `/api/alerts/unlink` | Connect or disconnect Telegram (wallet session) |
| POST | `/api/alerts/watches`, `/api/alerts/watches/remove` | Edit the watchlist: `address` (wallet session) |
| POST | `/api/alerts/delete` | Delete everything stored for the wallet (wallet session) |
| POST | `/api/alerts/run` | Run one check (`CRON_SECRET` bearer) |
| GET | `/api/ai/status` | Configured AI models and the last result of each; `?check=1` makes a real call (at most every 5 minutes) and answers 503 if all fail |
| POST | `/api/ai/draft` | Draft fields from `description` |
| POST | `/api/ai/explain` | Explain a report: `scanId` |
| POST | `/api/simulations` | Gas estimate: `name`, `symbol`, `supply` |
| GET | `/api/launches` | Factory launch events with liquidity, volume and logo, 40 per page: `offset` |
| POST | `/api/verify` | Submit source for a GHOSTBYTE contract: `address` |
| POST | `/api/academy/check` | Check a lesson answer: `id`, `answer` |
| GET | `/api/progress` | Server account progress (wallet session) |
| POST | `/api/progress/launches`, `/api/progress/delete` | Count launches, or delete account data (wallet session) |
| GET | `/api/radar` | Explorer token index, 50 per page: `cursor` |

## Wallet sign-in

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/challenge` | Get a single-use message for `address` |
| POST | `/api/auth/verify` | Send `address` and `signature`, receive a one-hour token |
| GET | `/api/auth/me` | Read the session with `Authorization: Bearer` |

## Example

```bash
curl -X POST http://localhost:3000/api/scans \
  -H "content-type: application/json" \
  -d '{"address":"0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02"}'
```

## Rate limits

Most endpoints allow 20 to 30 requests per minute per client.
