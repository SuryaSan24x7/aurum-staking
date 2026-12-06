const CACHE_NAME = "aurum-stake-v1";
const SHELL_ASSETS = [
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/aurum-mark.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const rootUrl = new URL("/", self.location.origin).href;
      const shellResponse = await fetch(rootUrl);
      if (!shellResponse.ok) throw new Error("Unable to cache the Aurum Stake app shell");

      const html = await shellResponse.clone().text();
      await cache.put(rootUrl, shellResponse);

      await Promise.all(
        SHELL_ASSETS.map(async (path) => {
          const assetUrl = new URL(path, self.location.origin).href;
          const response = await fetch(assetUrl);
          if (!response.ok) throw new Error(`Unable to cache ${path}`);
          await cache.put(assetUrl, response);
        }),
      );

      const sameOriginAssets = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)]
        .map((match) => match[1])
        .filter((source) => typeof source === "string")
        .map((source) => new URL(source, self.location.origin))
        .filter((url) => url.origin === self.location.origin);

      await Promise.all(
        [...new Set(sameOriginAssets.map((url) => url.href))].map(async (assetUrl) => {
          try {
            const response = await fetch(assetUrl);
            if (response.ok) await cache.put(assetUrl, response);
          } catch {
            // Optional build assets are cached when they are first requested.
          }
        }),
      );

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith("aurum-stake-") && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          return (await caches.match(request)) ?? (await caches.match(new URL("/", self.location.origin).href)) ?? Response.error();
        }
      })(),
    );
    return;
  }

  if (
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico"
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })(),
    );
  }
});