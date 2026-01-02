<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1QeuYwApw8wbaGACoIiNnRnqI6k5xFQ9c

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `CHATGPTAPIKEY` in [.env.local](.env.local)
3. (Optional) Start the API server (separate terminal) if you want AI features:
   `npm run server`
4. Run the app:
   `npm run dev`

## Environment Variables (Client)

These are read via `import.meta.env`:

- `VITE_API_BASE_URL` - REST API base URL (optional).
- `VITE_AI_BASE_URL` - AI proxy base URL (optional, defaults to `VITE_API_BASE_URL` or `/api`).
- `VITE_LOG_LEVEL` - `debug|info|warn|error` (default: `debug` in dev, `info` in prod).
- `VITE_LOG_ENDPOINT` - Optional remote log endpoint for client-side error logging.
- `VITE_ENABLE_ERROR_TOASTS` - Enable global error toasts if a UI hook is added later.

Server-side values (Node):

- `CHATGPTAPIKEY` - OpenAI API key for the proxy server.
- `CHATGPT_MODEL` - Optional model override (default in server).
- `OPENAI_BASE_URL` - Optional base URL override (default: `https://api.openai.com/v1`).
- `VITE_DISABLE_AI` - Set to `true` to run the UI without starting the API server (AI features use demo fallback).
- `PORT` - API server port (default: 5050).

## Error Logging Policy

Client errors are logged via `services/logger.ts`. By default they go to console.
If `VITE_LOG_ENDPOINT` is set, logs are also sent to that endpoint.

## Testing

See `docs/SMOKE_TEST.md` for a lightweight manual test checklist.
