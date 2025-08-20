self.addEventListener("install", event => {
    event.waitUntil(
        caches.open("Vitalé-cache").then(cache => {
            return cache.addAll([
                "/",
                "/index.html",
                "/nutrition.html",
                "/planner.html",
                "/contact.html",
                "/community.html",
                "/style.css",
                "/script.js",
                "https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js",
                "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js",
                "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"
            ]);
        })
    );
});

self.addEventListener("fetch", event => {
    event.respondWith(
        caches.match(event.request).then(response => {
            return response || fetch(event.request);
        })
    );
});