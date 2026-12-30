const CACHE = "oracoes-catolicas-v1.2.0";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html")))
  );
});

// ===== Lembrete do Angelus (push da Central de Avisos) =====
self.addEventListener("push", e => {
  let dados = {};
  try { dados = e.data?.json() ?? {}; } catch { dados = { body: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(dados.title || "Angelus 🔔", {
    body: dados.body || "O Anjo do Senhor anunciou a Maria. Toque para rezar.",
    icon: new URL("icons/icon-192.png", self.location.href).href,
    badge: new URL("icons/icon-192.png", self.location.href).href,
    tag: dados.tipo && dados.data ? `oracoes-${dados.tipo}-${dados.data}` : "oracoes-angelus",
    data: { url: dados.url || "./#oracao/angelus" },
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const destino = new URL(e.notification.data?.url || "./", self.location.href).href;
  e.waitUntil((async () => {
    const janelas = await clients.matchAll({ type: "window", includeUncontrolled: true });
    const base = new URL("./", self.location.href).pathname;
    const aberta = janelas.find(c => new URL(c.url).pathname.startsWith(base));
    if (aberta) { await aberta.focus(); if ("navigate" in aberta) await aberta.navigate(destino).catch(() => {}); }
    else await clients.openWindow(destino);
  })());
});
self.addEventListener("pushsubscriptionchange", e => {
  const opcoes = e.oldSubscription?.options;
  if (opcoes) e.waitUntil(self.registration.pushManager.subscribe(opcoes).catch(() => {}));
});
