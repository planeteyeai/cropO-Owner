# CropO Owner + Marketing Dashboard

Web frontend with two portals on one login screen:

- **Owner** — read-only farmers, shipments, field reports
- **Marketing** — staff FCM notifications + offer management (existing `/api/admin/ops/` APIs)

## Stack

- React + Vite + TypeScript
- React Router
- Fetch-based API client

## Setup

```bash
npm install
```

Copy `.env.example` to `.env` if needed:

```
VITE_API_BASE_URL=http://127.0.0.1:8001
```

Docker Django is on host **8001**. Ensure the backend allows your frontend origin (e.g. `http://localhost:5173`).

## Run

```bash
npm run dev
```

## Demo owner credentials (local)

- Phone: `9111111111`
- Password: `farm@123`
- Role: `owner`

Uses **only** `POST /api/farmers/owner/login/` — never the farmer login endpoint.

## Routes

| Route | Purpose |
|-------|---------|
| `/login` | Choose Owner or Marketing, then sign in |
| `/farmers` | Owner: searchable farmer list |
| `/farmers/:id` | Owner: farmer detail (plots + crops) |
| `/shipments` | Owner: shipment records |
| `/marketing` | Marketing overview |
| `/marketing/notifications` | Send FCM via admin-ops |
| `/marketing/offers` | Edit offers + media |
| `/` | Redirect based on auth |

## Marketing notes

- Uses `POST /api/admin/ops/login/` (staff / `is_staff`)
- Requires backend `ENABLE_ADMIN_OPS=true` (often on with DEBUG)
- Firebase credentials stay on the server — frontend only calls admin-ops
- Offer **create/hard-delete** are not exposed by admin-ops; create rows in Django admin, deactivate from this panel
- Owner and Marketing sessions use separate localStorage keys so they do not overwrite each other

## Scope

Owner portal remains read-only for farmers/shipments. Marketing can send FCM and patch offers via existing APIs only.
