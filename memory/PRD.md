# Mill Camera (Electron CCTV viewer)

## Original problem statement
"ek software banao electron based jismai mai mere mill ke saare ip camera add karke mill ke computer mai dekh saku"
User choices: 17-32 cameras; network auto-discovery, snapshot, recording, password lock; Windows 10/11; camera brand unknown. User writes Hinglish.

## User persona
Mill owner / CCTV room operator, non-technical.

## Architecture
- `desktop/`: Electron main + preload + `lib/` (ffmpeg live fMP4 -> MSE, segment recorder, ONVIF + port 554 scan, JSON store with scrypt password and safeStorage secrets)
- `frontend/`: renderer UI. `window.nvr` in Electron; in a browser `src/api/demo.js` (MOCKED demo)
- `backend/server.py`: only `/api/download/info` and `/api/download/windows` for the built zip
- Windows build: `cd /app/desktop && yarn build:win` -> `dist/MillCamera-Windows.zip` (gitignored; rebuild after UI/main changes or if missing)

## Implemented (Dec 2026)
Password lock, live grid 1-36 with paging, sub/main stream, add single / manual RTSP / DVR-NVR bulk, network discovery, snapshot, record with 10-min segments and size limit auto-delete, playback, settings.

## Testing status
Electron E2E on Linux/Xvfb with a fake RTSP server passed; web demo + download APIs passed (test_reports/iteration_1.json). NOT tested: Windows machine, real cameras, H.265.

## Backlog
- P1: verify with real mill cameras; Windows auto-start and tray recording
- P2: Escape key exits single view; resumable download; FastAPI lifespan; code signing / installer
