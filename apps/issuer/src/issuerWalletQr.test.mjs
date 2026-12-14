import test from "node:test";
import assert from "node:assert/strict";
import { issuerWalletQr } from "./issuerWalletQr.ts";

function matrix(path) {
  const result = Array.from({ length: 29 }, () => Array(29).fill(false));
  for (const match of path.matchAll(/M(\d+),(\d+)h1v1h-1z/g)) result[Number(match[2]) - 4][Number(match[1]) - 4] = true;
  return result;
}

test("QR accepts only one valid EVM address", () => {
  assert.equal(issuerWalletQr("0x123"), null);
  assert.equal(issuerWalletQr("0x" + "g".repeat(40)), null);
  assert.ok(issuerWalletQr("0x" + "a".repeat(40)));
});

test("QR has version 3-L format bits and reconstructable address payload", () => {
  const address = "0x71b8c9315a7efb88cD2e142b94C22a190aB7F126";
  const modules = matrix(issuerWalletQr(address));
  const positions = [
    ...Array.from({ length: 6 }, (_, i) => [i, 8]),
    [7, 8], [8, 8], [8, 7],
    ...Array.from({ length: 6 }, (_, i) => [8, 5 - i]),
  ];
  const format = positions.reduce((sum, [row, col], i) => sum | (Number(modules[row][col]) << i), 0);
  assert.equal(format, 0x77c4); // L error correction, mask 0

  const reserved = Array.from({ length: 29 }, () => Array(29).fill(false));
  const mark = (row, col) => { if (row >= 0 && col >= 0 && row < 29 && col < 29) reserved[row][col] = true; };
  for (const [row, col] of [[3, 3], [3, 25], [25, 3]])
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) mark(row + dy, col + dx);
  for (let i = 8; i < 21; i++) { mark(6, i); mark(i, 6); }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(22 + dy, 22 + dx);
  for (let i = 0; i <= 8; i++) if (i !== 6) { mark(8, i); mark(i, 8); }
  for (let i = 21; i < 29; i++) { mark(8, i); mark(i, 8); }
  const bits = [];
  for (let col = 28; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    const up = ((col + 1) & 2) === 0;
    for (let vertical = 0; vertical < 29; vertical++) {
      const row = up ? 28 - vertical : vertical;
      for (const x of [col, col - 1]) if (!reserved[row][x])
        bits.push(Number(modules[row][x] !== ((row + x) % 2 === 0)));
    }
  }
  assert.equal(bits.length, 567);
  const read = (start, length) => parseInt(bits.slice(start, start + length).join(""), 2);
  assert.equal(read(0, 4), 4); // byte mode
  assert.equal(read(4, 8), address.length);
  const decoded = Array.from({ length: address.length }, (_, i) => String.fromCharCode(read(12 + i * 8, 8))).join("");
  assert.equal(decoded, address);
});
