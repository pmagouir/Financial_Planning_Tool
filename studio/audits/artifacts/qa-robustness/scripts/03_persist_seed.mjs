// Pre-seed a Node localStorage file. argv: JSON object of raw key -> raw string value.
const seed = JSON.parse(process.argv[2]);
localStorage.clear();
for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
