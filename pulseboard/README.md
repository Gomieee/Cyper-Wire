# ⚡ PulseBoard

A tiny, self-hosted uptime & productivity pulse dashboard. No build step, no database, no cloud dependency — just Node.js and a static front end.

Add any URL, PulseBoard pings it every 60 seconds, and you get a clean web dashboard showing uptime %, latency, and a sparkline history for each target.

![status](https://img.shields.io/badge/status-active-brightgreen)
![license](https://img.shields.io/badge/license-MIT-blue)
![node](https://img.shields.io/badge/node-%3E%3D18-green)

## Why

Most uptime monitors are either a paid SaaS or require a database + Docker Compose just to try out. PulseBoard is a single `npm start` away — good for side projects, home labs, or learning how a monitoring tool works under the hood.

## Features

- 🟢 Add/remove HTTP(S) monitors from the web UI
- ⏱ Automatic checks every 60 seconds (configurable)
- 📊 Uptime percentage + latency sparkline per target
- 💾 Flat-file JSON storage — zero setup, easy to inspect/back up
- 🪶 No frontend framework, no build tools, no dependencies

## Getting started

```bash
npm install
npm start
```

Then open [http://localhost:3000](http://localhost:3000).

Change the port with the `PORT` environment variable:

```bash
PORT=8080 npm start
```

## How it works

- `server/index.js` — a plain Node `http` server that serves the static frontend and exposes a small JSON API (`/api/targets`, `/api/status`, `/api/check`)
- `server/data.json` — flat-file storage for targets and check history
- `public/` — the dashboard UI (HTML/CSS/vanilla JS, no build step)

## API

| Method | Path                | Description                  |
|--------|----------------------|-------------------------------|
| GET    | `/api/targets`       | List monitored targets        |
| POST   | `/api/targets`       | Add a target `{ name, url }`  |
| DELETE | `/api/targets/:id`   | Remove a target               |
| GET    | `/api/status`        | Current status + history      |
| POST   | `/api/check`         | Trigger an immediate check    |

## Roadmap ideas

- [ ] Email / webhook alerts on downtime
- [ ] Multiple check types (TCP port, keyword match)
- [ ] Auth for multi-user hosting
- [ ] Dark/light theme toggle

Contributions and forks welcome — open an issue or PR.

## License

MIT © Kamlesh Kasambe
