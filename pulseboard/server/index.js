import http from "node:http";
import { readFile, readFileSync, writeFile } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const DATA_FILE = path.join(__dirname, "data.json");
const PORT = process.env.PORT || 3000;
const CHECK_INTERVAL_MS = 60_000;

function loadData() {
  try {
    return JSON.parse(readFileSync(DATA_FILE, "utf8"));
  } catch {
    return { targets: [], history: {} };
  }
}

function saveData(data) {
  writeFile(DATA_FILE, JSON.stringify(data, null, 2), () => {});
}

let state = loadData();

async function checkTarget(target) {
  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(target.url, { method: "GET", signal: controller.signal });
    clearTimeout(timeout);
    return {
      timestamp: startedAt,
      ok: res.ok,
      status: res.status,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      timestamp: startedAt,
      ok: false,
      status: 0,
      latencyMs: Date.now() - startedAt,
      error: String(err.message || err),
    };
  }
}

async function runChecks() {
  for (const target of state.targets) {
    const result = await checkTarget(target);
    if (!state.history[target.id]) state.history[target.id] = [];
    state.history[target.id].push(result);
    if (state.history[target.id].length > 200) {
      state.history[target.id] = state.history[target.id].slice(-200);
    }
  }
  saveData(state);
}

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};

function serveStatic(req, res) {
  let filePath = req.url === "/" ? "/index.html" : req.url;
  filePath = path.join(PUBLIC_DIR, filePath);
  const ext = path.extname(filePath);
  readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  });
}

function json(res, statusCode, body) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/targets" && req.method === "GET") {
    return json(res, 200, state.targets);
  }

  if (url.pathname === "/api/targets" && req.method === "POST") {
    const body = await readBody(req);
    if (!body.url) return json(res, 400, { error: "url is required" });
    const target = {
      id: crypto.randomUUID(),
      name: body.name || body.url,
      url: body.url,
      createdAt: Date.now(),
    };
    state.targets.push(target);
    state.history[target.id] = [];
    saveData(state);
    return json(res, 201, target);
  }

  if (url.pathname.startsWith("/api/targets/") && req.method === "DELETE") {
    const id = url.pathname.split("/").pop();
    state.targets = state.targets.filter((t) => t.id !== id);
    delete state.history[id];
    saveData(state);
    return json(res, 204, {});
  }

  if (url.pathname === "/api/status" && req.method === "GET") {
    const summary = state.targets.map((t) => {
      const h = state.history[t.id] || [];
      const last = h[h.length - 1];
      const upCount = h.filter((x) => x.ok).length;
      return {
        ...t,
        last: last || null,
        uptimePercent: h.length ? Math.round((upCount / h.length) * 1000) / 10 : null,
        history: h.slice(-50),
      };
    });
    return json(res, 200, summary);
  }

  if (url.pathname === "/api/check" && req.method === "POST") {
    await runChecks();
    return json(res, 200, { ok: true });
  }

  if (url.pathname.startsWith("/api/")) {
    return json(res, 404, { error: "not found" });
  }

  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`PulseBoard running at http://localhost:${PORT}`);
  runChecks();
  setInterval(runChecks, CHECK_INTERVAL_MS);
});
