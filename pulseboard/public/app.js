const cardsEl = document.getElementById("cards");
const form = document.getElementById("add-form");

async function fetchStatus() {
  const res = await fetch("/api/status");
  const data = await res.json();
  render(data);
}

function render(targets) {
  cardsEl.innerHTML = "";
  if (!targets.length) {
    cardsEl.innerHTML = `<p style="color:#8a94a6">No monitors yet — add one above.</p>`;
    return;
  }
  for (const t of targets) {
    const up = t.last?.ok;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-header">
        <div>
          <div class="card-title">
            <span class="status-dot ${up ? "status-up" : "status-down"}"></span>${escapeHtml(t.name)}
          </div>
          <div class="card-url">${escapeHtml(t.url)}</div>
        </div>
        <button class="delete-btn" data-id="${t.id}">✕</button>
      </div>
      <div class="uptime">
        ${t.uptimePercent === null ? "No data yet" : `${t.uptimePercent}% uptime`}
        ${t.last ? ` · ${t.last.latencyMs}ms` : ""}
      </div>
      <div class="sparkline">${renderBars(t.history)}</div>
    `;
    cardsEl.appendChild(card);
  }

  cardsEl.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await fetch(`/api/targets/${btn.dataset.id}`, { method: "DELETE" });
      fetchStatus();
    });
  });
}

function renderBars(history) {
  return history
    .map((h) => {
      const height = Math.max(6, Math.min(30, h.latencyMs / 20));
      const color = h.ok ? "#22c55e" : "#ef4444";
      return `<div class="bar" style="height:${height}px;background:${color}"></div>`;
    })
    .join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const url = document.getElementById("url").value.trim();
  if (!url) return;
  await fetch("/api/targets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, url }),
  });
  form.reset();
  await fetch("/api/check", { method: "POST" });
  fetchStatus();
});

fetchStatus();
setInterval(fetchStatus, 15000);
