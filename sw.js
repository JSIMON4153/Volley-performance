// Permet d'installer Volley-étude comme une app. Ne garde rien en cache : les données restent toujours à jour.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
