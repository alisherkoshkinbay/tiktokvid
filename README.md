# tiktokvid

«КЕК» — кодпен жасалған тік (1080×1920) cel-shading анимация. Three.js + Canvas 2D, дыбысы Python-мен синтезделген.

    npm i && pip install numpy scipy && ./build.sh   # → out/kek.mp4

- `src/shots.js` — сюжет: кадрлар, қозғалыс, камера, дыбыс оқиғалары
- `src/sets.js` — сахналар; `src/engine.js` — кейіпкерлер мен қаңқа; `src/main.js` — фон, эффектілер
- `audio.py` — музыка мен дыбыстар
- `node render.mjs preview 15` — жылдам алдын ала қарау кадрлары (`out/preview`)
