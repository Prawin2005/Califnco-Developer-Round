# Califnco Daily Instagram Automation (Phase F)

## Files
- `instagram_queue_template.csv` — Product queue template ready to import into Google Sheets.
- `califnco_daily_instagram_workflow.json` — Exported 10-node n8n workflow (sanitized with `$env.*` placeholders — no hardcoded API keys):
  1. **Schedule Trigger** (Daily 9:00 AM)
  2. **Get row(s) in sheet** (Google Sheets OAuth2 — filters `posting_status = pending`)
  3. **Limit** (1 product per execution)
  4. **Pollinations Image** (AI product image generation)
  5. **Cloudinary Upload** (public HTTPS `secure_url`)
  6. **Groq Text** (`openai/gpt-oss-120b` — factual caption + emojis + 5 hashtags)
  7. **Prepare Instagram Post** (`image_url` + `caption`)
  8. **PostWire Connection Test** (`GET https://postwire.io/api/me`)
  9. **Publish Instagram Post** (`POST https://postwire.io/api/post` to Instagram)
  10. **Update row in sheet** (`posting_status = posted`, `posted_at`, `image_url`)

## Required Environment Variables (in `automation/.env` — Never Commit)
- `GOOGLE_SHEET_ID` — ID of your imported Google Sheet
- `POLLINATIONS_API_KEY` — Pollinations API key (`sk_...`)
- `GROQ_API_KEY` — Groq API key (`gsk_...`)
- `CLOUDINARY_CLOUD_NAME` & `CLOUDINARY_UPLOAD_PRESET` — Unsigned Cloudinary upload preset
- `POSTWIRE_API_KEY` — PostWire API key (`pw_live_...`) connected to your Instagram account

## Running Locally on Node.js or Docker
1. Fill `automation/.env` (starting from `.env.example`).
2. Start n8n from `califnco/automation/` using either:
   - **Node.js (no Docker needed):** `node start-n8n.cjs`
   - **Docker Compose:** `docker compose up -d`
   (Both automatically set `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` and open `http://localhost:5678`.)
3. Click **`...` -> Import from File...** and select `califnco_daily_instagram_workflow.json`.
4. Reconnect your **Google Sheets OAuth2** credential on **Get row(s) in sheet** and **Update row in sheet**.
5. Click **Execute workflow** to verify every node turns green, then switch the top-right toggle to **Active** for the daily 9:00 AM schedule.
