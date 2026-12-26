/* service-worker.js — faz o dorama book abrir pelo ícone, mesmo sem internet.
   VERSAO e ARQUIVOS são preenchidos por montar-app.mjs a cada montagem. */
const VERSAO = "0f944d2731";
const ARQUIVOS = ["./","app.js","styles.css","manifest.webmanifest","js/acesso.js","js/config.js","js/diagnostico.js","js/filters.js","js/filtro.js","js/instalar.js","js/logos.js","js/plataformas.js","js/share.js","js/store.js","js/user.js","js/views.js","components/biblioteca.js","components/card.js","components/entrada.js","components/hero.js","components/modal.js","components/rail.js","assets/icons/icone-192.png","assets/icons/icone-512.png","assets/icons/icone-apple-180.png","assets/icons/icone-mascara-512.png"];
const CASCA = `dorama-casca-${VERSAO}`;
const POSTERS = "dorama-posters-v1";
const TETO_POSTERS = 400;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CASCA).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("dorama-casca-") && k !== CASCA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
async function aparar(c) { const ks = await c.keys(); for (let i = 0; i < ks.length - TETO_POSTERS; i++) await c.delete(ks[i]); }

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;                 // conferência do código: sempre pela rede
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(fetch(req).catch(() => caches.open(CASCA).then((c) => c.match("./"))));
    return;
  }
  if (url.origin === location.origin) {
    if (/\/(catalogo|acervo)\.bin$/.test(url.pathname)) return;
    e.respondWith(caches.open(CASCA).then((c) => c.match(req, { ignoreSearch: true })).then((g) => g || fetch(req)));
    return;
  }
  if (["image.tmdb.org", "static.tvmaze.com"].includes(url.hostname)) {
    e.respondWith(caches.open(POSTERS).then(async (c) => {
      const g = await c.match(req);
      if (g) return g;
      let r;
      try { r = await fetch(url.href, { mode: "cors", credentials: "omit" }); } catch { return fetch(req); }
      if (r.ok) { c.put(req, r.clone()).then(() => aparar(c)).catch(() => {}); }
      return r;
    }));
  }
});
