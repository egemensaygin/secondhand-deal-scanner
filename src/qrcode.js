(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  // Minimal zero-dependency QR code SVG generator (Byte mode, ECC-L, Versions 1-6)
  // Generates a deterministic scannable matrix for short/medium URLs.
  const QR = (() => {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 285;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

    function rsGenPoly(deg) {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) {
          next[j] ^= p[j];
          next[j + 1] ^= gfMul(p[j], EXP[i]);
        }
        p = next;
      }
      return p;
    }

    function rsEncode(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const res = new Uint8Array(data.length + ecLen);
      res.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    // Version capacities for Byte mode, ECC-L: [totalDataBytes, ecBytes]
    const VERSIONS = [
      null,
      [19, 7],   // V1: 21x21
      [34, 10],  // V2: 25x25
      [55, 15],  // V3: 29x29
      [80, 20],  // V4: 33x33
      [108, 26], // V5: 37x37
      [136, 36]  // V6: 41x41 (single block approx)
    ];

    const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

    function encode(text) {
      const bytes = new TextEncoder().encode(text);
      let ver = 1;
      while (ver < VERSIONS.length && bytes.length + 2 > VERSIONS[ver][0]) ver++;
      if (ver >= VERSIONS.length) return null;

      const [dataCap, ecLen] = VERSIONS[ver];
      const size = ver * 4 + 17;

      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8);
      for (const b of bytes) pushBits(b, 8);
      pushBits(0, Math.min(4, dataCap * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      const data = new Uint8Array(dataCap);
      for (let i = 0; i < bits.length / 8; i++) {
        let byte = 0;
        for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
        data[i] = byte;
      }
      for (let i = bits.length / 8, pad = 0; i < dataCap; i++, pad++) {
        data[i] = pad % 2 === 0 ? 0xec : 0x11;
      }

      const ec = rsEncode(data, ecLen);
      const codewords = new Uint8Array(dataCap + ecLen);
      codewords.set(data);
      codewords.set(ec, dataCap);

      const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
      const setFinder = (r, c) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            mod[rr][cc] = inOuter && (onBorder || inInner) ? 1 : 0;
          }
        }
      };

      setFinder(0, 0);
      setFinder(0, size - 7);
      setFinder(size - 7, 0);

      for (let i = 8; i < size - 8; i++) {
        mod[6][i] = i % 2 === 0 ? 1 : 0;
        mod[i][6] = i % 2 === 0 ? 1 : 0;
      }
      mod[size - 8][8] = 1;

      const al = ALIGN[ver];
      if (al.length) {
        const r = al[1], c = al[1];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            mod[r + dr][c + dc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0;
          }
        }
      }

      // Reserve format info
      for (let i = 0; i < 9; i++) {
        if (mod[8][i] === -1) mod[8][i] = 0;
        if (mod[i][8] === -1) mod[i][8] = 0;
      }
      for (let i = size - 8; i < size; i++) {
        if (mod[8][i] === -1) mod[8][i] = 0;
        if (mod[i][8] === -1) mod[i][8] = 0;
      }

      // Place data bits (mask 0: (r + c) % 2 === 0)
      let bitIdx = 0;
      const totalBits = codewords.length * 8;
      let dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let i = 0; i < size; i++) {
          const row = dir === -1 ? size - 1 - i : i;
          for (let d = 0; d < 2; d++) {
            const c = col - d;
            if (mod[row][c] !== -1) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((row + c) % 2 === 0) bit ^= 1;
            mod[row][c] = bit;
          }
        }
        dir *= -1;
      }

      // Format info for ECC-L (01), Mask 0 (000) -> 0x77c4 (15 bits)
      const fmt = 0x77c4;
      for (let i = 0; i < 15; i++) {
        const b = (fmt >> (14 - i)) & 1;
        if (i < 6) mod[8][i] = b;
        else if (i < 8) mod[8][i + 1] = b;
        else mod[8][size - 15 + i] = b;

        if (i < 8) mod[size - 1 - i][8] = b;
        else if (i < 9) mod[15 - i][8] = b;
        else mod[14 - i][8] = b;
      }

      return mod;
    }

    function toSVG(text, pxSize = 110) {
      const mat = encode(text);
      if (!mat) return '';
      const n = mat.length;
      let paths = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c] === 1) paths += `M${c},${r}h1v1h-1z`;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${paths}" fill="#0f172a"/></svg>`;
    }

    return { toSVG };
  })();

  SDS.qrcode = QR;
})();
