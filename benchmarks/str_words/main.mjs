const wordsBase = [
  "The", "Quick", "Brown", "Fox", "Jumps", "Over", "Lazy", "Dogs",
  "Fero", "Fast", "Native", "Systems", "Compiler", "Memory", "Async", "Stream",
];
const nLines = 80000;
const parts = new Array(nLines);
for (let i = 0; i < nLines; i++) {
  parts[i] =
    `${wordsBase[i & 15]} ${wordsBase[(i * 3 + 1) & 15]} ${wordsBase[(i * 7 + 2) & 15]} ` +
    `Sector_${i % 251} Alpha_${i % 97} Beta_${i % 53} Gamma_${i % 193}`;
}
const text = parts.join("\n");

const counts = new Map();
let total = 0;
for (const tok of text.split(/\s+/)) {
  if (tok.length === 0) continue;
  const lower = tok.toLowerCase();
  counts.set(lower, (counts.get(lower) || 0) + 1);
  total++;
}

console.log(
  `${counts.size}:${total}:${counts.get("the") || 0}:${counts.get("sector_42") || 0}:${counts.get("gamma_100") || 0}`
);
