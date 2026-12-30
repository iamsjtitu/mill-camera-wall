# Mill Camera (Electron CCTV viewer)

## Original problem statement
"ek software banao electron based jismai mai mere mill ke saare ip camera add karke mill ke computer mai dekh saku"
User choices: 17-32 cameras; network auto-discovery, snapshot, recording, password lock; Windows 10/11; camera brand unknown. User writes Hinglish.

## User persona
Mill owner / CCTV room operator, non-technical.

## Architecture
- `desktop/`: Electron main + preload + `lib/` (ffmpeg live fMP4 -> MSE, manual clip recorder (`lib/clips.js`), ONVIF + port 554 scan, JSON store with scrypt password and safeStorage secrets)
- `frontend/`: renderer UI. `window.nvr` in Electron; in a browser `src/api/demo.js` (MOCKED demo, incl. simulated updater in `demoUpdater.js`)
- `backend/server.py`: only `/api/download/info` and `/api/download/windows` for the built zip
- Windows build: `cd /app/desktop && yarn build:win` -> `dist/MillCamera-Windows.zip` (gitignored; rebuild after UI/main changes or if missing)

## Implemented (Dec 2026)
Password lock, live grid 1-36 with paging, sub/main stream, add single / manual RTSP / DVR-NVR bulk, network discovery, snapshot, manual clips, playback, settings.

## Testing status
Electron E2E on Linux/Xvfb with a fake RTSP server passed; web demo + download APIs passed (test_reports/iteration_1.json). NOT tested: Windows machine, real cameras, H.265.

## Backlog
- P1: verify with real mill cameras; Windows auto-start and tray recording
- P2: Escape key exits single view; resumable download; FastAPI lifespan; code signing / installer

## Added (Dec 2026, iteration 2)
Auto update (electron-updater + `.github/workflows/release.yml`: push to main/master builds NSIS installer, version 1.0.<run>, publishes a GitHub Release; repo must be public), update banner with progress, version display, developer credit footer (9x.Design), click tile to enlarge + Esc to close, DVR/NVR auto-detect all channels, show-password eye.
Not verified: GitHub Actions run, NSIS build (cannot run on arm64 pod), real update on Windows.
Iteration 2 testing: web demo 19/19 passed (test_reports/iteration_2.json); Electron Xvfb DVR add, enlarge, Esc passed.

## Changed (Dec 2026, iteration 3, user request)
No continuous/automatic recording, no auto-delete, no "record all", no max-GB setting. Record button saves a clip to <folder>/Clips (30 min max), like a photo. Area screens (camera.zone) with create/edit dialog; click camera name on a tile to rename/set area. Electron Xvfb test passed (/tmp/e2e/t3.js).
P1 tray/background recording idea is dropped (user does not want recording).

## Iteration 4
Drag-and-drop camera order (swap; tiles and sidebar; persisted). Electron Xvfb test passed (/tmp/e2e/t4.js).

## Iteration 5
Auto start (Settings toggle, `--autostart` opens view-only camera screen without password; all other IPC needs password). Mouse-wheel digital zoom + pan in big view. Electron Xvfb test passed (/tmp/e2e/t5.js). Windows login-item registration not verified.

## Iteration 6
Zoom photo: saves only the visible zoomed region at source resolution to Snapshots (not available in view-only). Electron Xvfb test passed (/tmp/e2e/t6.js).

## Iteration 7
Photo stamp (name + date/time strip under every photo, rendered on canvas in renderer) and Photos tab (gallery, camera/date filter, viewer, delete). Electron Xvfb test passed (/tmp/e2e/t7.js).

## Iteration 8
User GitHub run #1 (iamsjtitu/mill-camera-wall) failed at publish: 422 "Published releases must have a valid tag". Workflow now builds with --publish never and publishes via `gh release create --target $GITHUB_SHA`. Repo returns 404 anonymously (private): in-app updates need it public (or a token/public-releases-repo solution).

## Iteration 9: Internet viewing via Cloudflare Tunnel
User choices: own domain only (tunnel token), view-only remote, same password as the software (min 8 chars enforced for remote).
`desktop/lib/{remote,remoteAccess,tunnel,sessions}.js`: loopback server :8787 serving the renderer + /api + /ws/stream, spawns cloudflared (pinned 2026.12.2, sha256 checked by scripts/fetch-cloudflared.sh). Frontend `api/remote.js`. Settings > "Internet se dekhein". Electron Xvfb test with fake cloudflared passed (/tmp/e2e/t8.js).
Not verified: real Cloudflare account/domain, iPhone Safari, Windows. Cloudflare Free/Pro/Business terms restrict video via proxy (user must be told).

## Iteration 10 (user bug: CP Plus/VIGI mill, bulk add showed wrong password)
Company auto-detected from RTSP realm (`lib/detect.js`), "auto" default in forms, saved wrong brands fixed on app start, re-adding existing cameras updates password/company, fixed false "password galat" from hex addresses. Electron test /tmp/e2e/t9.js passed. User cameras: CPPLUS + TP-Link VIGI at 192.168.31.x.

## Iteration 11
User domain camera.9x.design (tunnel "camera"). Close (X) now hides to tray (`lib/tray.js`, tray.png), Exit via tray menu; before-quit saves clips. Remote browsers always get H.264 (`startWebStream`, H.265 transcoded, 1.5 Mbps cap), explicit play() with tap fallback, 25s stall watchdog. User report: browser stuck "jud raha hai" (browser/device unknown, not reproduced exactly). Test /tmp/e2e/t10.js passed (bash run10.sh).

## Iteration 12
Tray lock (settings.trayLock, default on: closing to tray locks a full session; view-only stays view-only). Left/right arrows switch camera in big view (within area). Electron Xvfb test passed (/tmp/e2e/t11.js).

## Iteration 13
Swipe left/right in big view (`useSwipe.js`, not when zoomed). Verified with emulated touch on the web preview at 390x844; not on a real phone.

## Iteration 14 (user bug: LG TV browser black screen)
Causes (reproduced on Chromium 73/59 via electron 5 / 1.8 in /tmp/tv): bundle not transpiled for old Chromium; missing globalThis; fetch without credentials; Referrer-Policy no-referrer -> Origin null -> 403; CSP self not covering ws. Fixed; browserslist chrome>=53, react-app-polyfill, public/static/legacy.js. LG TVs play only one video at a time -> TV user agent forces 1-camera layout, remote arrows change camera. TV test harness: /tmp/tv/{serve.js,flow.js,probe.js,p59.js,run59.sh}. Not tested on real TV; webOS 4 shows light colours; webOS 3 and older unsupported. (/tmp/e2e/t10.js now stops at tray-lock step by design.)

## Iteration 15 (user: browser blurry, slow, buffering)
Remote big view now re-encoded (clear 1920@15fps 2Mbps; "Slow internet mode" 960@12fps 700k); grid copies H.264 sub (else 640@12 400k); 2s client buffer cushion for remote; desktop HD toggle (main stream for <=4 tiles). Harness /tmp/tv/runnet.sh passed. User upload speed unknown; not tested on real network.

## Iteration 16
Auto Quality for remote viewers (`quality.js`, `QualitySelect.jsx`; levels 0-2; 3 stalls/30s steps down, 2 min calm steps up with backoff; replaces Slow internet button). Tests: /tmp/tv/quality.test.mjs, /tmp/tv/runauto.sh (RATE=110000 throttled proxy; PORT_=8790 unthrottled).

## Dec 2026: cameras stay connected
- Enlarge/Esc, tab, page, layout and area changes no longer reconnect (useKept.js, CameraVideo.jsx: light stream always on, sharp stream layered on top). Remote browsers keep max 9; TV keeps 1. Verified in iteration_13.
