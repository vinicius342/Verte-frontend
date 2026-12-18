// Limpa qualquer service worker antigo (ex.: PWA do app) que ainda controle
// este dominio e o mantenha preso a uma versao em cache.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      clients.forEach((client) => {
        client.navigate(client.url).catch(() => {});
      });
    })(),
  );
});
