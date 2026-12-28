const version='ourtrip-static-v32'
const assets=['./','./index.html','./app.webmanifest','./apple.webmanifest','./launch.js','./arrival.js','./arrival.css','./reading.js','./reading.css','./place-saves.js','./editor.js','./editor.css','./install.html','./install.js','./install.css','./qr.js','./style.css','./balance.css','./rental.js','./atmosphere.css','./atmosphere.js','./fflate.js','./workbook.js','./forecast.js','./forecast-ui.js','./forecast.css','./app.js','./parking.js','./parking.css','./wallet.css','./wallet-store.js','./wallet.js','./return-pass.js','./pdfjs/pdf.min.mjs','./pdfjs/pdf.worker.min.mjs','./jsQR.js','./favorites.js','./favorites.css','./winter.svg','./icon192.png','./icon512.png','./apple.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ourtrip-static-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(caches.open(version).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
