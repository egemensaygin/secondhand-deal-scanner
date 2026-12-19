(() => {
  'use strict';

  const SDS = (window.__SDS = window.__SDS || {});

  // Zero-dependency ISO/IEC 18004 QR code SVG generator (Byte mode, ECC-L, Versions 1-6)
  // Includes proper 2-block RS interleaving for Version 6 and mandatory 4-module quiet zone.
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

    // ISO/IEC 18004 Table 9 for ECC-L: [totalDataBytes, ecBytesPerBlock, numBlocks]
    const VERSIONS = [
      null,
      [19, 7, 1],   // V1: 21x21 (1 block of 19 data, 7 ec)
      [34, 10, 1],  // V2: 25x25 (1 block of 34 data, 10 ec)
      [55, 15, 1],  // V3: 29x29 (1 block of 55 data, 15 ec)
      [80, 20, 1],  // V4: 33x33 (1 block of 80 data, 20 ec)
      [108, 26, 1], // V5: 37x37 (1 block of 108 data, 26 ec)
      [136, 18, 2]  // V6: 41x41 (2 interleaved blocks of 68 data, 18 ec each)
    ];

    const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

    // Format info bits (15-bit BCH) for ECC-L (01) and Masks 0..7
    const FORMAT_INFO_L = [
      0x77c4, 0x72f3, 0x7daa, 0x789d,
      0x662f, 0x6318, 0x6c41, 0x6976
    ];

    const MASK_FNS = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    function buildCodewords(data, ecPerBlock, numBlocks) {
      if (numBlocks === 1) {
        const ec = rsEncode(data, ecPerBlock);
        const out = new Uint8Array(data.length + ec.length);
        out.set(data);
        out.set(ec, data.length);
        return out;
      }
      const blockLen = data.length / numBlocks;
      const dBlocks = [];
      const ecBlocks = [];
      for (let b = 0; b < numBlocks; b++) {
        const slice = data.subarray(b * blockLen, (b + 1) * blockLen);
        dBlocks.push(slice);
        ecBlocks.push(rsEncode(slice, ecPerBlock));
      }
      const out = new Uint8Array(data.length + ecPerBlock * numBlocks);
      let offset = 0;
      for (let i = 0; i < blockLen; i++) {
        for (let b = 0; b < numBlocks; b++) out[offset++] = dBlocks[b][i];
      }
      for (let i = 0; i < ecPerBlock; i++) {
        for (let b = 0; b < numBlocks; b++) out[offset++] = ecBlocks[b][i];
      }
      return out;
    }

    function scorePenalty(mat) {
      const n = mat.length;
      let penalty = 0;
      // Rule 1: 5+ consecutive same-colored modules in rows & cols
      for (let i = 0; i < n; i++) {
        let runR = 1, runC = 1;
        for (let j = 1; j < n; j++) {
          if (mat[i][j] === mat[i][j - 1]) {
            runR++;
            if (runR === 5) penalty += 3;
            else if (runR > 5) penalty += 1;
          } else runR = 1;

          if (mat[j][i] === mat[j - 1][i]) {
            runC++;
            if (runC === 5) penalty += 3;
            else if (runC > 5) penalty += 1;
          } else runC = 1;
        }
      }
      // Rule 2: 2x2 solid blocks
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const v = mat[r][c];
          if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
            penalty += 3;
          }
        }
      }
      return penalty;
    }

    function encode(text) {
      const bytes = new TextEncoder().encode(String(text ?? ''));
      let ver = 1;
      while (ver < VERSIONS.length && bytes.length + 2 > VERSIONS[ver][0]) ver++;
      if (ver >= VERSIONS.length) return null;

      const [dataCap, ecPerBlock, numBlocks] = VERSIONS[ver];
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

      const codewords = buildCodewords(data, ecPerBlock, numBlocks);

      const base = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
      const setFinder = (r, c) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            base[rr][cc] = inOuter && (onBorder || inInner) ? 1 : 0;
          }
        }
      };

      setFinder(0, 0);
      setFinder(0, size - 7);
      setFinder(size - 7, 0);

      for (let i = 8; i < size - 8; i++) {
        base[6][i] = i % 2 === 0 ? 1 : 0;
        base[i][6] = i % 2 === 0 ? 1 : 0;
      }
      base[size - 8][8] = 1;

      const al = ALIGN[ver];
      if (al.length) {
        const r = al[1], c = al[1];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            base[r + dr][c + dc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0;
          }
        }
      }

      // Reserve format info cells
      for (let i = 0; i < 9; i++) {
        if (base[8][i] === -1) base[8][i] = 0;
        if (base[i][8] === -1) base[i][8] = 0;
      }
      for (let i = size - 8; i < size; i++) {
        if (base[8][i] === -1) base[8][i] = 0;
        if (base[i][8] === -1) base[i][8] = 0;
      }

      let bestMat = null;
      let bestScore = Infinity;
      const totalBits = codewords.length * 8;

      for (let maskIdx = 0; maskIdx < 8; maskIdx++) {
        const maskFn = MASK_FNS[maskIdx];
        const mod = base.map(row => Int8Array.from(row));
        let bitIdx = 0;
        let dir = -1;

        for (let col = size - 1; col > 0; col -= 2) {
          if (col === 6) col--;
          for (let i = 0; i < size; i++) {
            const row = dir === -1 ? size - 1 - i : i;
            for (let d = 0; d < 2; d++) {
              const c = col - d;
              if (base[row][c] !== -1) continue;
              let bit = 0;
              if (bitIdx < totalBits) {
                bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
                bitIdx++;
              }
              if (maskFn(row, c)) bit ^= 1;
              mod[row][c] = bit;
            }
          }
          dir *= -1;
        }

        const fmt = FORMAT_INFO_L[maskIdx];
        for (let i = 0; i < 15; i++) {
          const b = (fmt >> (14 - i)) & 1;
          if (i < 6) mod[8][i] = b;
          else if (i < 8) mod[8][i + 1] = b;
          else mod[8][size - 15 + i] = b;

          if (i < 8) mod[size - 1 - i][8] = b;
          else if (i < 9) mod[15 - i][8] = b;
          else mod[14 - i][8] = b;
        }

        const penalty = scorePenalty(mod);
        if (penalty < bestScore) {
          bestScore = penalty;
          bestMat = mod;
        }
      }

      return bestMat;
    }

    function toSVG(text, pxSize = 110) {
      const mat = encode(text);
      if (!mat) return '';
      const n = mat.length;
      const q = 4; // Mandatory 4-module ISO quiet zone
      const total = n + q * 2;
      let paths = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c] === 1) paths += `M${c},${r}h1v1h-1z`;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-q} ${-q} ${total} ${total}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges"><rect x="${-q}" y="${-q}" width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#111827"/></svg>`;
    }

    return { encode, toSVG };
  })();

  SDS.qrcode = QR;
})();
