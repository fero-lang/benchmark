const levels = ["INFO", "WARN", "ERROR", "DEBUG", "TRACE"];
const users = ["alice", "bob_42", "charlie9", "dave_ops", "eve_admin", "frank01"];
const N = 30000;
const lines = new Array(N);
for (let i = 0; i < N; i++) {
  if (i % 5 === 0) {
    lines[i] = `--- heartbeat tick ${i} ok ---`;
  } else {
    const day = String((i % 28) + 1).padStart(2, "0");
    const mon = String((i % 12) + 1).padStart(2, "0");
    const ms = (i * 13 + 7) % 9999;
    lines[i] = `2026-${mon}-${day} ${levels[i % 5]} user=${users[i % 6]} ms=${ms} path=/api/v1/item/${i}`;
  }
}

const re = /([0-9]{4}-[0-9]{2}-[0-9]{2}) (INFO|WARN|ERROR) user=([a-z0-9_]+) ms=([0-9]+)/;
let matched = 0;
let sumMs = 0;
let sumUlen = 0;
for (let i = 0; i < N; i++) {
  const m = re.exec(lines[i]);
  if (m !== null) {
    matched++;
    sumUlen += m[3].length;
    sumMs += parseInt(m[4], 10);
  }
}
console.log(`${matched}:${sumUlen}:${sumMs}`);
