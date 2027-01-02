// Lets the site open without internet. It keeps one complete, checked copy of the site on the device.
/* files */
const VERSION = 'a340b5c1b967';
const FILES = {
 "index.html": "fb9b18f02720e36c59045088435a6a0efe27a346dc18a3b0fce91d433cbd7c95",
 "style.css": "3dee5dbcbc77823a2db4e6e5141ae927276838ef56600c94eab38c47c40155c9",
 "js/account.js": "039780927c10a1df9c18d256ce6015fa516bb1e87f19906024e0c8d69dcec929",
 "js/align.js": "33cc232eef10f7a892ccdc8711acbcdf318779ad02f9a5cebbbe604a1bb46968",
 "js/app.js": "21f738f51cd1433eb71a274a790acdf60b0316300de7291fe28a95023c30525f",
 "js/asr.js": "2d2bb383f1cb41f997769942751e21d7788a6bdc22d326ece27185bc90150f2f",
 "js/config.js": "71cc38f611c4934d89575bb03c8698cda50d0a2291d3c0983becd1acb374a8f0",
 "js/judge.js": "145373b736ea9598cf907afc6e69c3b482f941d7e095a794623015db27c074eb",
 "js/listen.js": "20ac01156fe358eb6009215a23191bf05b763053d1ed5ebbb703932ff0a33b02",
 "js/offline.js": "dc7218599a4571ffd4b453f53650fda5f687a8289d21557d3a5fd7995e680c37",
 "js/signs.js": "bc92be6c8e62682adbe648fce2bea371edc55f6f62b8f6b2704dd6d9ec188371",
 "js/store.js": "3798f712374a37d51345cb725a1776f72d25671230014040ae55919feb3c1b91",
 "js/worker.js": "c13fafbeed9379e16a7c13a1194ab4c4b0e2a36440912bb4366e49b2c519628b",
 "data/arabic.json": "8913f181863ae4f3af3739b5a28c97fe62d25533921608b42df26494b7ea0a95",
 "data/english.json": "25bd643da0fbdc13c665979be4e9308b80a3632d47889ff29260c126f73c57ab",
 "data/meta.json": "d029ef02ed841e5b964cf4650b5a36a4de7ba5412fe2702152aa02e7d19ccfd3",
 "data/spoken.json": "4d0d42b1cb5b48ed4e70bfc26aeee127fc311aed0c0bcc06a1aff11702d0026c",
 "data/urdu.json": "60cc7079405da08ea72fee6c26f5e5625c5817f18c041b6a8c2fe1f981ded737",
 "fonts/arabic.woff2": "a21ce400ecb760f62cc964b72be138770db181f23f7f31e0f759676870ccab0c",
 "fonts/figtree.woff2": "85d7f36bea5381fb9d47b8bf214dcac04a358c7f8676cb186cf0ecbc4ca3968f",
 "fonts/urdu.woff2": "8477a4d819c2e8be92836be3111480a0e6a5a6220142821bfe8870726fe6a1f4",
 "icons/icon-180.png": "cbe090551d6fa6d969d436179d27d0486fe168f793515e70963006e31d6a939c",
 "icons/icon-32.png": "c5bc57d20da4c6c119b3059a5bf9913d59d4cec9f67922606b98d0e8e99e62b3",
 "icons/icon.svg": "8a6a23f7354dcaebfd96f0e36d76358650d910a3b3270ef0a7e74c1e35665064",
 "firebase/app.js": "692bb507f8f710fa3e0151d53507cf84acc1f1d8d5f02c7862ecb30bc352e44f",
 "firebase/auth.js": "db48db119aa5cfe399d49f02e2e216ce45723178ce42e4e341a3610737b0c780",
 "firebase/firestore-lite.js": "77ff4ddcf3a40342257f03d0fe04c8f051860f3442442ed2cc837b9c7414f941",
 "audio/001001.mp3": "b36a204a31ce2ac1e23ce3b4ed3e16f862f74cfa54de4b0a246fe3579620b802",
 "audio/001002.mp3": "50eb656cf4490c63ceaf269c7c84b36d46cdf36f56d34a0e32f8051eb77bfb53",
 "audio/001003.mp3": "24e1c1dc98dbc01604e4ce71bd635c7fe1d08fa3f56e1a14dd35aee05fcaffcf",
 "audio/001004.mp3": "be5dd757e5bbee314fda37c6d6431fefa1fe335534a8247066778c0d494c97be",
 "audio/001005.mp3": "9e8496b0fcd85b35adcf2ba1bab7c086587e7523b44c3118302bcda1095e3286",
 "audio/001006.mp3": "c771008f0c5be2b0b9dddeeb927b336d49dbb903717111e0a48ebfe1f03dc7f8",
 "audio/001007.mp3": "ea3e883e2feea9642efd501d43e42a381cbccf912a8ada4535cb028d5783bc25",
 "audio/105001.mp3": "c30e0a277e4ff9d52b1d10add7e5c35066830f4e3bc5620052e1bbb69f587652",
 "audio/105002.mp3": "49be501c4c8fad4ddc3e54be0b2ffcf0d8ea0fcf1cd3f31e8ab14227caa45174",
 "audio/105003.mp3": "175c669a268af65b6f3c094cc25372a756de567837f937c8e14b1d9449ba6ba5",
 "audio/105004.mp3": "5e53c65103cd60aa1d557d3d0658234a507495558f060aa640d44a77c4e8657b",
 "audio/105005.mp3": "9486fd2fbdf4183060290f15ef8146c3ed533b3e3ea36ee6a32390a95621657c",
 "audio/106001.mp3": "b09a15d49146725047261ff24db81122dffb88cc5190b373e6e364d4e0071748",
 "audio/106002.mp3": "812b5db2c124efddc318505a5f2e058d86338be98f6d6b8bfc90a21063082253",
 "audio/106003.mp3": "9126dddf23946b3bc4e4e338e21018a4740037ac4ef871406ad65b55b5b02036",
 "audio/106004.mp3": "e5f168b37cbcf14deff3c7c8080e4c29b5b030f98b5d90607d070ce53b894a82",
 "audio/107001.mp3": "b62efa815f3363266db587ff2b66b84966540b97ff8107b1a48d274e7c52e454",
 "audio/107002.mp3": "783fb29292cdc7d3680bf97ee8e80a8a84c374a0745e8bd416bd2d9e53b16c29",
 "audio/107003.mp3": "66cb3ab1112f0f933bf3b9f128782639fe228b9e0fb6f276647af7de384d68de",
 "audio/107004.mp3": "8cc230e9d8be04769e79bad614068af449543dd63457a68b1395c1786a73ff5c",
 "audio/107005.mp3": "1b303c17c93539a55259296f201c55be86588cf190d5613cd039b0768fb12fe8",
 "audio/107006.mp3": "381ad08ff53ee7adadda67d46945c48521f8188819981daf059959cbf8469f71",
 "audio/107007.mp3": "c170c48f106aedc63548612940445125ee34e4fcc025a5adcb90291a25e107cc",
 "audio/108001.mp3": "0998236e3895822edf085992ae65c58156bf784765207e3674ef650a9380f57b",
 "audio/108002.mp3": "cdc9e40d450208af4dd3c985426db4b0ad41e2787f2b87929eb0c78c49370a2e",
 "audio/108003.mp3": "d99ae5b7857774b1887cb46e540379589421e5b6db7c6cf9d555b9d23071edbe",
 "audio/109001.mp3": "86f43d7f703e913c0d6181b82b2118e59ae416ef466060d100185638350944a7",
 "audio/109002.mp3": "6ea655a2ab644aeb99e756c3c329f6e9c46e616d808650b4f71e4b9e4ab5ae96",
 "audio/109003.mp3": "2897f6077987a2f2da71c8e4e229346a657119fd472d600c2132802bf9c6e1b9",
 "audio/109004.mp3": "4f34759e795e460ac40018cffde6ec49afb2ef92e1ba295690059c94a391aebf",
 "audio/109005.mp3": "4828ed18243b3ccb94bdedbf8510dd0e347c733e509f69dc23d280c145dff2a5",
 "audio/109006.mp3": "8f35734e30e88263f62d78c71930acf250af11974e68f06f070f64a00effee2e",
 "audio/110001.mp3": "4e17c85be76c3dbf1e1e946629ba11963ed97c39f44e4ff00e0a00c30c127af0",
 "audio/110002.mp3": "dcc61f9b780d1e90172bbed420c9d341a03ec99abb6742bb9f5287c6beb84a89",
 "audio/110003.mp3": "8517ec8fdbd72e4d3a4925f8e518a2b09917bacbb2fc900bc6d084f82db4deb2",
 "audio/111001.mp3": "85441d7d5a53af58767294045baf6777ee613a2ae40ab6c86ebe87e49fbaad39",
 "audio/111002.mp3": "036c5e1caf9228ffcb31bcab54841fcefc72a94ff8b3d5dd7eeab6ae833cc5e0",
 "audio/111003.mp3": "ab00f7d58b18ab75d03916d8307a0eaaa814dcc90f924c830f4b4cc94f1ebb7e",
 "audio/111004.mp3": "5ac32855a0dba35a08da4b7e75185f7df1ced9fc3f2d9ebdb92bfff0017c5e00",
 "audio/111005.mp3": "7ef670ac4b4762914e847981b945d4e15862ed05d83ae72b9fca76c55149b1a6",
 "audio/112001.mp3": "eb118353fbb57c8d45990ca9db79d371611af9e37785692a6b5f9c4f6a9e830d",
 "audio/112002.mp3": "f4821732f2604f5052afd4e67d3c30cd9d15e30da365272f855f57b6f34932a4",
 "audio/112003.mp3": "b3198c684a7197cd4375f95a74ef31d542a3e0572c0eebb2d7d32fcc68e76536",
 "audio/112004.mp3": "d92dc1e7da0e56a02bb835998ced4b2237d27e6f4fe0e70f057071071e807c86",
 "audio/113001.mp3": "a7d6a107f8f51cb2d61241a762f28982e00d1df4c54ee2d7fb2155a2aa985178",
 "audio/113002.mp3": "0e6e9e9137550dfb707488b36fabce09431de1d055f8cc39d33eaca2753d61b1",
 "audio/113003.mp3": "b1392a0c597b7f152a55d44f73a7e7dee2c80d21adeac041a96b81bdc46b5673",
 "audio/113004.mp3": "803046f8a7133c7b296ec4739f56d6f7cc0556f93aa083cefbd831ff499954a3",
 "audio/113005.mp3": "492d372f1a6e61b97ce594de2859c0fa456c928702e133b13fe66acadd311288",
 "audio/114001.mp3": "2e62a5d8e16130007e4c6a3d0cf9041c233a8d7d4ebd02ad093d45f5c6c8572b",
 "audio/114002.mp3": "fca6ab4a0bdb4381ca0799121e5af75c1b93134bb3cc2ca74ca28f3017ed7aaa",
 "audio/114003.mp3": "16ce7af8feb9f793a4346c5ced62c4bf4eafa001fdddeeecd58bb356ab05e73f",
 "audio/114004.mp3": "ff699cbd66fda184c9a1ca3ea67e940bb754c4d510c9b3bb7ef11cc45b4f30f3",
 "audio/114005.mp3": "541d914129af684005ca864d7ee37a129bfa3d5c3a6cfa08c7eacf856c0713e0",
 "audio/114006.mp3": "8a3589d68a479a7bbea961ae4ac8b71fb22e6eb98695733ec34fab39ddd9b55b",
 "ort/ort.js": "c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234",
 "ort/ort-wasm.js": "30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3",
 "model/tokens.json": "f0de4a4889189f1d5ca687b5ce746943fcacb8e068f03b5ca365406c2c8facc3"
};
/* end */
const CACHE = 'quran-site-' + VERSION, HOME = new URL('./', self.registration.scope).href;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

// Saves every file. If one is missing or is from another version, nothing is used and the old copy stays.
async function save() {
  const old = (await caches.keys()).filter(k => k.startsWith('quran-site-') && k !== CACHE), cache = await caches.open(CACHE), list = Object.entries(FILES);
  const one = async ([path, sum]) => {
    const url = HOME + path; if (await cache.match(url)) return;
    const good = async res => { if (!res || !res.ok) return null; const body = await res.arrayBuffer(); return hex(await crypto.subtle.digest('SHA-256', body)) === sum ? new Response(body, { headers: { 'Content-Type': res.headers.get('Content-Type') || '', 'Content-Length': body.byteLength } }) : null; };
    let found = null; for (const k of old) found ||= await good(await (await caches.open(k)).match(url)); // unchanged files are not downloaded again
    found ||= await good(await fetch(url, { cache: 'reload' })); if (!found) throw new Error('not ready: ' + path);
    await cache.put(url, found);
  };
  const lane = async () => { while (list.length) await one(list.shift()); };
  await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
}
self.addEventListener('install', e => e.waitUntil(save()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('quran-site-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'use new version') self.skipWaiting(); });

// iPhones ask for audio in pieces, so a saved file is cut to the piece they ask for.
async function piece(res, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''); if (!m || (!m[1] && !m[2])) return res;
  const body = await res.arrayBuffer(), n = body.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(body.slice(a, b + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const { request } = e, url = request.url.split(/[?#]/)[0]; if (request.method !== 'GET' || !url.startsWith(HOME)) return;
  const path = url.slice(HOME.length) || 'index.html'; if (!Object.hasOwn(FILES, path)) return;
  e.respondWith((async () => { const kept = await (await caches.open(CACHE)).match(HOME + path); return kept ? piece(kept, request.headers.get('range')) : fetch(request); })());
});
