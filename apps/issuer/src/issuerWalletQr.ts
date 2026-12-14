/** QR Model 2, version 3-L, byte mode for one 42-character EVM address. */
const SIZE = 29;
const DATA_BYTES = 55;
const ECC_BYTES = 15;

function multiply(a: number, b: number) {
  let result = 0;
  for (let i = 7; i >= 0; i--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((b >>> i) & 1) * a;
  }
  return result;
}

function ecc(data: number[]) {
  const divisor = Array(ECC_BYTES).fill(0);
  divisor[ECC_BYTES - 1] = 1;
  let root = 1;
  for (let i = 0; i < ECC_BYTES; i++) {
    for (let j = 0; j < ECC_BYTES; j++) {
      divisor[j] = multiply(divisor[j], root);
      if (j + 1 < ECC_BYTES) divisor[j] ^= divisor[j + 1];
    }
    root = multiply(root, 2);
  }
  const result = Array(ECC_BYTES).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift()!;
    result.push(0);
    for (let i = 0; i < ECC_BYTES; i++) result[i] ^= multiply(divisor[i], factor);
  }
  return result;
}

export function issuerWalletQr(address: string): string | null {
  if (!/^0x[a-f\d]{40}$/i.test(address)) return null;
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(address.length, 8);
  for (const character of address) push(character.charCodeAt(0), 8);
  push(0, Math.min(4, DATA_BYTES * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0; data.length < DATA_BYTES; pad++) data.push(pad % 2 ? 0x11 : 0xec);
  const codewords = [...data, ...ecc(data)];
  const modules = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const reserved = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const set = (row: number, col: number, black: boolean) => {
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return;
    modules[row][col] = black;
    reserved[row][col] = true;
  };
  for (const [row, col] of [[3, 3], [3, SIZE - 4], [SIZE - 4, 3]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const distance = Math.max(Math.abs(dx), Math.abs(dy));
      set(row + dy, col + dx, distance !== 2 && distance !== 4);
    }
  }
  for (let i = 8; i < SIZE - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
    set(22 + dy, 22 + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  // Reserve both copies of format information and the fixed dark module.
  for (let i = 0; i <= 8; i++) { if (i !== 6) { set(8, i, false); set(i, 8, false); } }
  for (let i = SIZE - 8; i < SIZE; i++) { set(8, i, false); set(i, 8, false); }
  set(SIZE - 8, 8, true);

  let bitIndex = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vertical = 0; vertical < SIZE; vertical++) {
      const row = upward ? SIZE - 1 - vertical : vertical;
      for (let offset = 0; offset < 2; offset++) {
        const col = right - offset;
        if (reserved[row][col]) continue;
        const byte = codewords[bitIndex >>> 3];
        const bit = bitIndex < codewords.length * 8 ? ((byte >>> (7 - (bitIndex & 7))) & 1) !== 0 : false;
        modules[row][col] = bit !== ((row + col) % 2 === 0); // mask 0
        bitIndex++;
      }
    }
  }
  if (bitIndex !== 567) throw Error("QR module layout mismatch");
  const formatData = 0b01000; // L, mask 0
  let remainder = formatData << 10;
  for (let i = 14; i >= 10; i--) remainder ^= ((remainder >>> i) & 1) * (0x537 << (i - 10));
  const format = ((formatData << 10) | remainder) ^ 0x5412;
  const formatBit = (index: number) => ((format >>> index) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(i, 8, formatBit(i));
  set(7, 8, formatBit(6)); set(8, 8, formatBit(7)); set(8, 7, formatBit(8));
  for (let i = 9; i < 15; i++) set(8, 14 - i, formatBit(i));
  for (let i = 0; i < 8; i++) set(8, SIZE - 1 - i, formatBit(i));
  for (let i = 8; i < 15; i++) set(SIZE - 15 + i, 8, formatBit(i));
  set(SIZE - 8, 8, true);

  const path: string[] = [];
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++)
    if (modules[row][col]) path.push(`M${col + 4},${row + 4}h1v1h-1z`);
  return path.join("");
}
