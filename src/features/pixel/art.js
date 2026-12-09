/* 1in3M pixel art kit on the Codixel core. */
// 1in3M pixel art, built on Codixel's core (MIT). Scenes and small characters drawn in code.
// Works in Node (preview sheets) and in the browser (P passed in).


function make(P) {
  const R = (seed) => P.rng(seed >>> 0)
  // Codixel colors are packed numbers or [r,g,b]; accept '#rrggbb' too.
  const _col = P.col
  P.col = (c) => (typeof c === 'string' ? _col([parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]) : _col(c))
  const arr = (cols) => cols.map((c) => (typeof c === 'number' ? [c & 255, (c >>> 8) & 255, (c >>> 16) & 255] : c))
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

  // ---------- palettes (hue-shifted ramps, Codixel style) ----------
  const ramp = (n, hue, sat, l0, l1, shift = 40) => P.hueRamp(n, { hue, sat, light: [l0, l1], shift })
  const SKIN = {
    light: ramp(3, 25, 0.45, 0.55, 0.82, 15),
    tan: ramp(3, 26, 0.45, 0.45, 0.72, 15),
    brown: ramp(3, 24, 0.42, 0.3, 0.55, 15),
    dark: ramp(3, 20, 0.35, 0.16, 0.38, 15),
  }
  const HAIR = {
    black: ramp(3, 230, 0.15, 0.06, 0.2, 10),
    brown: ramp(3, 25, 0.35, 0.16, 0.34, 10),
    blond: ramp(3, 45, 0.55, 0.45, 0.7, 10),
    red: ramp(3, 15, 0.55, 0.28, 0.48, 10),
    grey: ramp(3, 220, 0.05, 0.55, 0.8, 5),
  }
  const CLOTH_HUES = [205, 350, 140, 40, 270, 15, 185, 320, 95, 225]

  // Skin and hair by country: a plausible mix, not a stereotype of one look.
  const LOOKS = {
    MNG: [['tan', 'black', 8], ['light', 'black', 2]], KAZ: [['tan', 'black', 6], ['light', 'brown', 4]],
    CHN: [['light', 'black', 6], ['tan', 'black', 4]], KOR: [['light', 'black', 8], ['tan', 'black', 2]], JPN: [['light', 'black', 8], ['tan', 'black', 2]],
    VNM: [['tan', 'black', 8], ['light', 'black', 2]], THA: [['tan', 'black', 7], ['brown', 'black', 3]], SGP: [['light', 'black', 5], ['tan', 'black', 3], ['brown', 'black', 2]],
    IND: [['brown', 'black', 7], ['tan', 'black', 3]], NGA: [['dark', 'black', 10]], BRA: [['tan', 'brown', 4], ['light', 'brown', 3], ['brown', 'black', 3]],
    USA: [['light', 'brown', 5], ['dark', 'black', 2], ['tan', 'black', 2], ['light', 'blond', 1]], CAN: [['light', 'brown', 6], ['tan', 'black', 2], ['light', 'blond', 2]],
    GBR: [['light', 'brown', 6], ['light', 'blond', 2], ['brown', 'black', 1], ['light', 'red', 1]], AUS: [['light', 'brown', 6], ['light', 'blond', 3], ['tan', 'black', 1]],
    FRA: [['light', 'brown', 7], ['dark', 'black', 1], ['tan', 'black', 2]], DEU: [['light', 'brown', 6], ['light', 'blond', 3], ['tan', 'black', 1]],
    SWE: [['light', 'blond', 6], ['light', 'brown', 4]], NOR: [['light', 'blond', 6], ['light', 'brown', 4]], RUS: [['light', 'brown', 6], ['light', 'blond', 4]],
  }
  function lookFor(iso, seed) {
    const opts = LOOKS[iso] || LOOKS.USA, r = R(seed)
    const tot = opts.reduce((a, o) => a + o[2], 0)
    let x = r() * tot
    for (const o of opts) if ((x -= o[2]) < 0) return { skin: o[0], hair: o[1] }
    return { skin: opts[0][0], hair: opts[0][1] }
  }

  // ---------- characters: a few pixels, chibi proportions ----------
  // stage: baby | kid | teen | adult | elder. Returns a Buf with a 1px outline, feet on the last row.
  function person(o) {
    const r = R(o.seed)
    const skin = SKIN[o.skin], hair = HAIR[o.stage === 'elder' ? 'grey' : o.hair]
    const ch = CLOTH_HUES[hash('c' + o.seed) % CLOTH_HUES.length]
    const shirt = ramp(3, ch, 0.45, 0.32, 0.6, 25), pants = ramp(3, (ch + 180) % 360, 0.2, 0.16, 0.32, 20)
    const deel = o.deel, F = o.gender === 'female'
    const dims = { baby: [7, 8], kid: [8, 13], teen: [8, 17], adult: [9, 20], elder: [9, 19] }[o.stage]
    const [W, H] = dims
    const b = new P.Buf(W, H)
    const px = (x, y, c) => b.pset(x, y, c)
    const fill = (x0, y0, x1, y1, c) => b.rect(x0, y0, x1, y1, c)
    if (o.stage === 'baby') {
      // swaddled baby: round head, blanket body
      const bl = ramp(3, o.gender === 'female' ? 340 : 200, 0.35, 0.55, 0.8, 20)
      fill(1, 0, 6, 4, skin[1]); fill(2, 0, 5, 1, hair[1]); px(2, 2, hair[0]); px(4, 2, hair[0])
      fill(0, 4, 7, 8, bl[1]); fill(0, 6, 7, 8, bl[0]); px(1, 4, bl[2]); px(2, 4, bl[2])
      return P.outline(b, ramp(1, 230, 0.2, 0.08, 0.08)[0])
    }
    const head = o.stage === 'kid' ? 6 : 7, hw = o.stage === 'kid' ? 6 : 7, hx = Math.floor((W - hw) / 2)
    // head
    fill(hx, 1, hx + hw, 1 + head, skin[1])
    fill(hx, 1 + head - 1, hx + hw, 1 + head, skin[0])
    // hair: top band + sides; long for many women and girls
    fill(hx, 0, hx + hw, 2, hair[1]); px(hx + 1, 0, hair[2])
    px(hx, 2, hair[1]); px(hx + hw - 1, 2, hair[1])
    if (F && o.stage !== 'elder') { fill(hx - 0, 2, hx + 1, 1 + head + 2, hair[1]); fill(hx + hw - 1, 2, hx + hw, 1 + head + 2, hair[0]) }
    if (F && o.stage === 'elder') { fill(hx + 1, -0, hx + hw - 1, 1, hair[2]); px(hx + hw, 1, hair[1]) }
    // eyes
    const ey = 1 + Math.floor(head / 2)
    px(hx + 1 + (hw > 6 ? 1 : 0), ey, '#1b1b24'); px(hx + hw - 2 - (hw > 6 ? 1 : 0), ey, '#1b1b24')
    if (o.stage === 'elder') { px(hx + 1, ey - 1, hair[0]); px(hx + hw - 2, ey - 1, hair[0]) }
    // body
    const by = 1 + head, legH = o.stage === 'kid' ? 2 : o.stage === 'teen' ? 4 : 5
    const bodyH = H - by - legH
    const bx0 = o.stage === 'kid' ? 1 : 1, bx1 = W - 1
    if (deel) {
      const d = ramp(3, deel, 0.5, 0.28, 0.55, 25)
      fill(bx0, by, bx1, H - 1, d[1]); fill(bx0, by, bx0 + 1, H - 1, d[0]); px(bx1 - 2, by, d[2])
      fill(bx0, by + Math.floor(bodyH / 2), bx1, by + Math.floor(bodyH / 2) + 1, ramp(1, 45, 0.7, 0.5, 0.5)[0]) // sash
      fill(bx0 + 1, H - 1, bx0 + 3, H, '#2a2124'); fill(bx1 - 3, H - 1, bx1 - 1, H, '#2a2124')
    } else {
      fill(bx0, by, bx1, by + bodyH, shirt[1]); fill(bx0, by, bx0 + 1, by + bodyH, shirt[0]); px(bx1 - 2, by, shirt[2])
      // arms (skin hands)
      px(bx0, by + bodyH - 1, skin[1]); px(bx1 - 1, by + bodyH - 1, skin[1])
      if (F && (o.stage === 'adult' || o.stage === 'teen') && r() < 0.5) {
        // skirt
        const sk = ramp(3, (ch + 30) % 360, 0.4, 0.26, 0.5, 20)
        fill(bx0, by + bodyH, bx1, H - 2, sk[1])
        fill(bx0 + 1, H - 2, bx0 + 3, H - 1, skin[1]); fill(bx1 - 3, H - 2, bx1 - 1, H - 1, skin[1])
      } else {
        fill(bx0 + 1, by + bodyH, bx1 - 1, H - 1, pants[1]); px(Math.floor(W / 2), H - 2, pants[0])
      }
      fill(bx0 + 1, H - 1, bx0 + 3, H, '#2a2124'); fill(bx1 - 3, H - 1, bx1 - 1, H, '#2a2124')
    }
    let out = P.outline(b, ramp(1, 230, 0.25, 0.07, 0.07)[0])
    if (o.stage === 'elder' && o.cane) {
      const w = new P.Buf(out.w + 2, out.h); w.sprite(out, 0, 0)
      for (let y = out.h - 9; y < out.h; y++) w.pset(out.w, y, '#6b4a2e')
      w.pset(out.w - 1, out.h - 9, '#6b4a2e'); out = w
    }
    return out
  }

  function pet(kind, seed) {
    const r = R(seed)
    const fur = kind === 'horse' ? ramp(3, 22, 0.45, 0.2, 0.45, 15) : r() < 0.5 ? ramp(3, 30, 0.4, 0.3, 0.6, 15) : ramp(3, 230, 0.1, 0.12, 0.35, 10)
    let b
    if (kind === 'horse') {
      b = new P.Buf(16, 13)
      b.rect(3, 4, 13, 9, fur[1]); b.rect(3, 8, 13, 9, fur[0])
      b.rect(11, 0, 14, 5, fur[1]); b.rect(14, 1, 16, 3, fur[1]); b.pset(12, 1, '#111')
      b.rect(10, 0, 12, 4, fur[0]) // mane
      for (const x of [4, 6, 10, 12]) b.rect(x, 9, x + 1, 13, fur[0])
      b.rect(1, 4, 3, 8, fur[0])
    } else if (kind === 'dog') {
      b = new P.Buf(9, 6)
      b.rect(1, 2, 7, 5, fur[1]); b.rect(6, 0, 9, 3, fur[1]); b.pset(7, 1, '#111'); b.pset(6, 0, fur[0])
      b.rect(1, 5, 2, 6, fur[0]); b.rect(5, 5, 6, 6, fur[0]); b.pset(0, 1, fur[1]); b.pset(0, 2, fur[1])
    } else {
      b = new P.Buf(8, 6)
      b.rect(1, 2, 6, 5, fur[1]); b.rect(5, 0, 8, 3, fur[1]); b.pset(5, -0, fur[2]); b.pset(7, 0, fur[2]); b.pset(6, 1, '#111')
      b.rect(1, 5, 2, 6, fur[0]); b.rect(4, 5, 5, 6, fur[0]); b.pset(0, 0, fur[1]); b.pset(0, 1, fur[1])
    }
    return P.outline(b, ramp(1, 230, 0.25, 0.07, 0.07)[0])
  }

  // ---------- scenes ----------
  // kind: ger-steppe | ger-district | apartment | house | rural-house | city
  function scene(o) {
    const W = o.w || 192, H = o.h || 64, b = new P.Buf(W, H), r = R(o.seed), night = !!o.night, winter = !!o.winter
    const horizon = Math.round(H * 0.62)
    // sky in flat bands, dither only where bands meet
    const sky = night ? ramp(5, 235, 0.35, 0.1, 0.3, 20) : winter ? ramp(5, 205, 0.25, 0.55, 0.85, 15) : ramp(5, 205, 0.5, 0.5, 0.82, 20)
    P.sky(b, { cols: sky, y0: 0, y1: horizon + 2 })
    if (night) {
      for (let i = 0; i < 40; i++) { const x = r() * W | 0, y = r() * horizon * 0.8 | 0; b.pset(x, y, r() < 0.2 ? '#fff6d8' : '#c9cfe6') }
      const mx = W * (0.15 + r() * 0.2), my = H * 0.18
      b.blob(mx, my, 5, '#f4ecc8'); b.blob(mx + 2.5, my - 1.5, 4.2, sky[0]) // crescent
    } else {
      const sx = W * (0.75 + r() * 0.15), sy = H * 0.16
      b.blob(sx, sy, 4.5, '#fff1b8'); b.ring(sx, sy, 5, 1.2, '#ffe39a', 0.4)
    }
    // clouds
    P.clouds(b, { base: H * 0.28, h: H * 0.16, cols: arr(night ? ramp(4, 230, 0.15, 0.25, 0.5) : ramp(4, 215, 0.12, 0.7, 0.97)), seed: o.seed % 997, t: 0, T: 1, amount: 0.9 })

    // far hills / mountains: one ridge line from fbm, hazed toward the sky
    const steppe = ['ger-steppe', 'ger-district', 'rural-house', 'house'].includes(o.kind)
    const farC = night ? ramp(3, 230, 0.2, 0.16, 0.24) : winter ? ramp(3, 210, 0.12, 0.62, 0.78) : ramp(3, steppe ? 150 : 210, 0.22, 0.38, 0.52)
    for (let x = 0; x < W; x++) {
      const top = horizon - 4 - P.fbm(x * 0.025, 0.5, 3, o.seed % 101) * (steppe ? 16 : 10)
      for (let y = Math.floor(top); y < horizon + 3; y++) b.pset(x, y, farC[P.band((y - top) / 18, 3, x, y)])
    }
    // city skyline for urban scenes
    if (o.kind === 'apartment' || o.kind === 'city') {
      const sc = night ? ramp(3, 230, 0.15, 0.12, 0.2) : ramp(3, 215, 0.12, 0.42, 0.55)
      let x = 0
      while (x < W) {
        const w = 6 + (r() * 10 | 0), h = 8 + (r() * (o.kind === 'city' ? 26 : 14) | 0)
        b.rect(x, horizon - h, x + w, horizon + 2, sc[1]); b.rect(x, horizon - h, x + 1, horizon + 2, sc[0])
        if (night) for (let yy = horizon - h + 2; yy < horizon; yy += 3) for (let xx = x + 2; xx < x + w - 1; xx += 2) if (r() < 0.35) b.pset(xx, yy, '#e9c46a')
        x += w + (r() * 3 | 0)
      }
    }
    // ground
    const gr = winter ? ramp(4, 210, 0.1, 0.7, 0.94, 10) : night ? ramp(4, 140, 0.25, 0.12, 0.26) : ramp(4, steppe ? 95 : 110, 0.4, 0.28, 0.5)
    const dirt = night ? ramp(3, 25, 0.25, 0.1, 0.18) : ramp(3, 28, 0.35, 0.2, 0.34)
    const gy = H - 14
    for (let y = horizon + 1; y < H; y++) for (let x = 0; x < W; x++) {
      if (y < gy) b.pset(x, y, gr[P.band(1 - (y - horizon) / (gy - horizon) * 0.7 + (P.fbm(x * 0.05, y * 0.2, 2, 7) - 0.5) * 0.4, 4, x, y)])
      else if (y < gy + 2) b.pset(x, y, gr[P.band(0.25, 4, x, y)])
      else b.pset(x, y, dirt[P.band(1 - (y - gy) / 14 + (P.fbm(x * 0.15, y * 0.3, 2, 9) - 0.5) * 0.3, 3, x, y)])
    }
    if (!winter) P.grass(b, { x0: 0, x1: W, count: W * 1.2, ground: () => gy + 1, hmin: 1, hmax: 3, cols: night ? ramp(3, 140, 0.3, 0.16, 0.3) : ramp(3, 100, 0.45, 0.3, 0.55), seed: o.seed % 50 })

    const hx = Math.round(W * (o.homeX ?? 0.12))
    const home = { 'ger-steppe': ger, 'ger-district': gerDistrict, apartment: apartment, house: woodHouse, 'rural-house': ruralHouse, city: apartment }[o.kind]
    if (home) home(b, hx, gy + 1, night, winter, r)
    // props
    // A horse stands beside the home: the family's own horse, or one on the steppe. Never in the family row.
    if (o.horse === true || (o.kind === 'ger-steppe' && o.horse !== false)) b.sprite(pet('horse', o.seed), Math.max(1, hx - 19), gy + 1 - 15)
    if (o.kind === 'apartment' || o.kind === 'ger-district' || o.kind === 'city') pole(b, Math.round(W * 0.42), gy + 1, night)
    return { buf: b, ground: gy + 1 }
  }

  function ger(b, x, base, night, winter) {
    const felt = winter ? ramp(3, 40, 0.15, 0.62, 0.86) : ramp(3, 40, 0.2, 0.55, 0.9, 20)
    const w = 30, h = 13, x0 = x, x1 = x + w
    b.rect(x0, base - h, x1, base, felt[1]); b.rect(x0, base - h, x0 + 3, base, felt[0]); b.rect(x1 - 6, base - h, x1, base, felt[2])
    // bands of rope
    b.rect(x0, base - h + 3, x1, base - h + 4, '#8a5a3a'); b.rect(x0, base - 4, x1, base - 3, '#8a5a3a')
    // roof
    b.poly([[x0 - 1, base - h], [x + w / 2 - 3, base - h - 7], [x + w / 2 + 3, base - h - 7], [x1 + 1, base - h]], felt[2])
    b.poly([[x0 - 1, base - h], [x + w / 2 - 3, base - h - 7], [x + w / 2 - 1, base - h - 7], [x0 + 5, base - h]], felt[1])
    b.rect(x + w / 2 - 3, base - h - 8, x + w / 2 + 3, base - h - 7, '#b4553d') // toono crown
    // stove pipe + smoke
    b.rect(x + w / 2 + 1, base - h - 11, x + w / 2 + 2, base - h - 7, '#3a3a40')
    b.blob(x + w / 2 + 3, base - h - 14, 2, night ? '#5a5f74' : '#d9dbe2', 0.6); b.blob(x + w / 2 + 5, base - h - 17, 2.5, night ? '#4b5064' : '#e6e8ee', 0.4)
    // orange door with ornament
    b.rect(x + 12, base - 9, x + 18, base, '#c8642c'); b.rect(x + 13, base - 8, x + 17, base - 1, '#e08a3c'); b.pset(x + 15, base - 6, '#f2c14e')
    if (night) b.rect(x + 13, base - 8, x + 17, base - 1, '#f0b44c')
  }
  function gerDistrict(b, x, base, night, winter, r) {
    // wooden fence (hashaa) with a small house and a ger behind it
    woodHouse(b, x + 34, base, night, winter, r, true)
    ger(b, x, base, night, winter)
    const wood = ramp(3, 28, 0.35, 0.22, 0.4)
    for (let xx = x - 4; xx < x + 80; xx += 3) b.rect(xx, base - 10, xx + 2, base, wood[(xx >> 1) % 3])
    b.rect(x - 4, base - 8, x + 80, base - 7, wood[0])
  }
  function apartment(b, x, base, night, _winter, r) {
    const wall = ramp(3, 30, 0.12, 0.45, 0.72, 15)
    const w = 46, h = 38
    b.rect(x, base - h, x + w, base, wall[1]); b.rect(x, base - h, x + 3, base, wall[0]); b.rect(x + w - 4, base - h, x + w, base, wall[2])
    for (let fy = base - h + 3; fy < base - 4; fy += 5) for (let fx = x + 4; fx < x + w - 4; fx += 6) {
      const lit = night ? r() < 0.55 : false
      b.rect(fx, fy, fx + 4, fy + 3, lit ? '#f0c35a' : night ? '#2b3045' : '#6f8fb0'); if (!night) b.pset(fx, fy, '#a8c4dc')
    }
    b.rect(x + w / 2 - 3, base - 6, x + w / 2 + 3, base, '#4a3a33')
    b.rect(x - 1, base - h - 1, x + w + 1, base - h, wall[0])
  }
  function woodHouse(b, x, base, night, winter, r, small) {
    const wood = ramp(3, 24, 0.4, 0.26, 0.48), roof = winter ? ramp(3, 210, 0.08, 0.75, 0.95) : ramp(3, 160, 0.35, 0.25, 0.45)
    const w = small ? 22 : 28, h = small ? 12 : 14
    b.rect(x, base - h, x + w, base, wood[1]); for (let yy = base - h + 2; yy < base; yy += 3) b.rect(x, yy, x + w, yy + 1, wood[0])
    b.poly([[x - 2, base - h], [x + w / 2, base - h - 8], [x + w + 2, base - h]], roof[1]); b.poly([[x - 2, base - h], [x + w / 2, base - h - 8], [x + w / 2, base - h]], roof[2])
    b.rect(x + 3, base - h + 3, x + 8, base - h + 7, night ? '#f0c35a' : '#7aa0c4'); b.rect(x + w - 9, base - 9, x + w - 4, base, '#5a3a26')
    b.rect(x + w - 6, base - h - 7, x + w - 4, base - h - 2, '#5b4b45')
  }
  function ruralHouse(b, x, base) {
    const mud = ramp(3, 28, 0.35, 0.32, 0.55), thatch = ramp(3, 40, 0.45, 0.32, 0.6)
    const w = 26, h = 11
    b.rect(x, base - h, x + w, base, mud[1]); b.rect(x, base - h, x + 3, base, mud[0])
    b.poly([[x - 4, base - h + 1], [x + w / 2, base - h - 11], [x + w + 4, base - h + 1]], thatch[1])
    for (let i = 0; i < 6; i++) b.line(x + w / 2, base - h - 10, x - 3 + i * 6, base - h, thatch[0])
    b.rect(x + 10, base - 8, x + 16, base, '#3b2a22')
  }
  function pole(b, x, base, night) {
    b.rect(x, base - 34, x + 2, base, '#5b4636'); b.rect(x - 5, base - 31, x + 7, base - 30, '#5b4636')
    b.line(x - 5, base - 31, x - 60, base - 27, night ? '#2a2c3a' : '#3d3d45'); b.line(x + 7, base - 31, x + 70, base - 26, night ? '#2a2c3a' : '#3d3d45')
  }


  // ---------- places: where the year happens (school, work, hospital). Own art, drawn in code. ----------
  // Interiors: kindergarten | classroom | office | hospital | shop | workshop | studio | cafe
  // Outdoors (reuse the sky and ground of scene()): campus | mine | construction
  function place(o) {
    const W = o.w || 192, H = o.h || 64, r = R(o.seed), night = !!o.night, winter = !!o.winter
    if (o.kind === 'playground' || o.kind === 'schoolyard' || o.kind === 'summer-camp') return kidOutdoor(o, W, H, night, winter, r)
    if (o.kind === 'ger-inside' || o.kind === 'flat-inside') return kidInside(o, W, H, night, winter, r)
    if (o.kind === 'campus' || o.kind === 'mine' || o.kind === 'construction') {
      const s = scene({ kind: 'none', seed: o.seed, night, winter, w: W, h: H, horse: false })
      const b = s.buf, g = s.ground, x = Math.round(W * 0.03)
      if (o.kind === 'campus') {
        const st = ramp(3, 35, 0.15, 0.5, 0.82, 10)
        b.rect(x, g - 36, x + 62, g, st[1]); b.rect(x, g - 36, x + 3, g, st[0]); b.rect(x + 58, g - 36, x + 62, g, st[2])
        b.poly([[x - 3, g - 36], [x + 31, g - 47], [x + 65, g - 36]], st[2]); b.poly([[x - 3, g - 36], [x + 31, g - 47], [x + 31, g - 36]], st[1])
        b.rect(x - 3, g - 37, x + 65, g - 35, st[0])
        for (let c = 0; c < 6; c++) { const cx = x + 6 + c * 10; b.rect(cx, g - 33, cx + 3, g - 4, st[2]); b.rect(cx, g - 33, cx + 1, g - 4, st[0]) }
        for (let i = 0; i < 3; i++) b.rect(x - 2 - i * 2, g - 3 + i, x + 64 + i * 2, g - 2 + i, st[i % 2 ? 0 : 1])
        b.rect(x + 25, g - 44, x + 37, g - 40, '#1e1d29'); b.rect(x + 27, g - 43, x + 35, g - 42, '#e3c04f')
        if (night) for (let c = 0; c < 5; c++) b.rect(x + 10 + c * 10, g - 28, x + 13 + c * 10, g - 24, '#f0c35a')
        for (const tx of [x + 74, x + 160]) { b.rect(tx, g - 12, tx + 2, g, '#5a3a26'); b.blob(tx + 1, g - 16, 6, winter ? '#dfe6ee' : night ? '#2f4a36' : '#5f9a5a'); b.blob(tx - 1, g - 18, 4, winter ? '#f3f6fa' : night ? '#3a5a42' : '#79b46c') }
      } else if (o.kind === 'mine') {
        const rock = ramp(4, 25, 0.3, 0.25, 0.55, 15)
        for (let xx = 0; xx < W; xx++) { const top = g - 6 - Math.max(0, 22 - Math.abs(xx - 40) * 0.45) - P.fbm(xx * 0.06, 1, 2, 3) * 6; for (let y = Math.floor(top); y < g; y++) b.pset(xx, y, rock[P.band((y - top) / 24, 4, xx, y)]) }
        for (let t = 0; t < 5; t++) b.line(6 + t * 12, g - 4 - t * 4, 74 - t * 6, g - 4 - t * 4, rock[0])
        // headframe and conveyor
        const hx = x + 80
        b.line(hx, g, hx + 8, g - 34, '#4a4a55'); b.line(hx + 16, g, hx + 8, g - 34, '#4a4a55'); b.line(hx + 3, g - 12, hx + 13, g - 12, '#4a4a55'); b.line(hx + 5, g - 22, hx + 11, g - 22, '#4a4a55')
        b.ring(hx + 8, g - 34, 3, 1, '#c8642c')
        b.line(hx + 16, g - 8, hx + 60, g - 24, '#3a3a40'); b.line(hx + 16, g - 7, hx + 60, g - 23, '#6b6b75')
        // dump truck
        const tx = x + 4
        b.rect(tx, g - 9, tx + 20, g - 3, '#e3a72f'); b.poly([[tx, g - 9], [tx + 4, g - 15], [tx + 16, g - 15], [tx + 20, g - 9]], '#cf8f20'); b.rect(tx + 21, g - 9, tx + 27, g - 3, '#e3a72f'); b.rect(tx + 23, g - 8, tx + 26, g - 6, '#6f8fb0')
        b.blob(tx + 5, g - 2, 2.6, '#26262c'); b.blob(tx + 22, g - 2, 2.6, '#26262c')
      } else {
        // a building going up: concrete frame, scaffolding, a tower crane
        const c = ramp(3, 210, 0.05, 0.45, 0.72), sx = x + 8
        for (let f = 0; f < 5; f++) { b.rect(sx, g - 8 - f * 8, sx + 52, g - 7 - f * 8, c[1]); for (let k = 0; k < 5; k++) b.rect(sx + k * 13, g - 8 - (f + 1) * 8, sx + k * 13 + 2, g - 8 - f * 8, c[f > 3 ? 0 : 2]) }
        for (let yy = g - 40; yy < g; yy += 4) b.line(sx + 54, yy, sx + 60, yy + 4, '#c8642c')
        b.rect(sx + 54, g - 40, sx + 55, g, '#8a5a3a'); b.rect(sx + 60, g - 40, sx + 61, g, '#8a5a3a')
        const cx = sx + 74
        b.rect(cx, g - 44, cx + 2, g, '#e3c04f'); for (let yy = g - 42; yy < g; yy += 4) b.line(cx, yy, cx + 2, yy + 3, '#b8932c')
        b.rect(cx - 30, g - 46, cx + 36, g - 44, '#e3c04f'); b.rect(cx - 30, g - 44, cx - 24, g - 40, '#4a4a55'); b.line(cx + 28, g - 44, cx + 28, g - 26, '#3a3a40'); b.rect(cx + 26, g - 26, cx + 31, g - 23, '#8a5a3a')
        b.rect(cx + 2, g - 48, cx + 8, g - 44, '#5f7fa0')
      }
      return { buf: b, ground: g }
    }
    const b = new P.Buf(W, H)
    const floorY = H - 12
    const hue = { kindergarten: 50, classroom: 150, office: 210, hospital: 185, shop: 30, workshop: 25, studio: 280, cafe: 20 }[o.kind] ?? 40
    const wall = ramp(4, hue, o.kind === 'hospital' || o.kind === 'office' ? 0.1 : 0.22, night ? 0.3 : 0.62, night ? 0.45 : 0.88, 12)
    for (let y = 0; y < floorY; y++) for (let x = 0; x < W; x++) b.pset(x, y, wall[P.band(0.35 + y / floorY * 0.55, 4, x, y) % 4])
    b.rect(0, floorY - 4, W, floorY, wall[1]) // skirting
    const floor = o.kind === 'workshop' ? ramp(3, 210, 0.05, 0.3, 0.45) : o.kind === 'hospital' ? ramp(3, 190, 0.12, 0.6, 0.78) : ramp(3, 28, 0.35, 0.28, 0.48)
    for (let y = floorY; y < H; y++) for (let x = 0; x < W; x++) b.pset(x, y, floor[((x >> 3) + (y >> 2)) % 2 ? 1 : (y - floorY < 2 ? 2 : 0)])
    // windows to the outside, sky by time and season
    const win = (wx, wy, ww, wh) => {
      b.rect(wx - 1, wy - 1, wx + ww + 1, wy + wh + 1, '#f3f0e9')
      const sk = night ? '#1f2440' : winter ? '#b8cde0' : '#8fc0e8'
      b.rect(wx, wy, wx + ww, wy + wh, sk)
      if (!night) b.rect(wx, wy + wh - 3, wx + ww, wy + wh, winter ? '#eef2f6' : '#7fae6a')
      else b.pset(wx + 2, wy + 2, '#f4ecc8')
      b.rect(wx + (ww >> 1), wy, wx + (ww >> 1) + 1, wy + wh, '#f3f0e9')
    }
    const lamp = (lx) => { b.rect(lx, 0, lx + 1, 4, '#3a3a40'); b.rect(lx - 3, 4, lx + 4, 6, '#e8e2c8'); if (night) b.blob(lx + 0.5, 9, 6, '#fff1b8', 0.18) }
    if (o.kind === 'kindergarten') {
      win(150, 8, 18, 16); lamp(60); lamp(120)
      const cols = ['#d6574f', '#4f8fd6', '#e3c04f', '#5f9a5a', '#c56fd0']
      for (let i = 0; i < 8; i++) { b.rect(6 + i * 7, 6, 11 + i * 7, 11, cols[i % 5]); b.pset(8 + i * 7, 8, '#f3f0e9') }
      for (let i = 0; i < 3; i++) { const dx = 70 + i * 20; b.rect(dx, 10, dx + 14, 22, '#f3f0e9'); b.blob(dx + 5, 15, 2.5, cols[(i + 2) % 5]); b.rect(dx + 2, 19, dx + 12, 20, cols[(i + 3) % 5]) }
      for (let i = 0; i < 6; i++) b.rect(8 + i * 5, floorY - 4, 12 + i * 5, floorY, cols[(i * 3) % 5])
      b.rect(4, floorY - 14, 6, floorY, '#8a5a3a'); b.blob(5, floorY - 16, 3, '#e3c04f')
    } else if (o.kind === 'classroom') {
      b.rect(8, 6, 74, 30, '#7a5a3a'); b.rect(10, 8, 72, 28, '#2f5a46')
      for (let i = 0; i < 4; i++) b.line(14, 12 + i * 4, 14 + (r() * 40 | 0) + 10, 12 + i * 4, '#d8e4dc')
      b.rect(52, 20, 62, 22, '#d8e4dc'); b.rect(10, 28, 72, 29, '#a07850')
      win(150, 6, 16, 18); win(172, 6, 16, 18); lamp(100)
      b.ring(90, 12, 4, 1, '#3a3a40'); b.pset(90, 12, '#3a3a40'); b.line(90, 12, 90, 9, '#3a3a40')
      b.rect(112, 8, 132, 22, '#e3d9b8'); b.blob(118, 14, 3, '#5f9a5a'); b.blob(126, 16, 4, '#4f8fd6')
      for (let d = 0; d < 3; d++) { const dx = 84 + d * 34; b.rect(dx, floorY - 6, dx + 16, floorY - 5, '#a07850'); b.rect(dx + 1, floorY - 5, dx + 2, floorY, '#7a5a3a'); b.rect(dx + 14, floorY - 5, dx + 15, floorY, '#7a5a3a') }
    } else if (o.kind === 'office') {
      for (let i = 0; i < 4; i++) win(10 + i * 24, 6, 18, 22)
      lamp(130); lamp(170)
      b.rect(112, 10, 140, 26, '#2a2c3a'); b.rect(114, 12, 138, 24, '#4f8fd6'); for (let i = 0; i < 4; i++) b.rect(117 + i * 5, 22 - i * 2 - (i % 2) * 2, 120 + i * 5, 23, '#e3c04f')
      b.rect(150, floorY - 18, 152, floorY, '#5a3a26'); b.blob(151, floorY - 21, 4.5, '#5f9a5a')
      for (let d = 0; d < 2; d++) { const dx = 8 + d * 44; b.rect(dx, floorY - 8, dx + 30, floorY - 7, '#ddd6c8'); b.rect(dx + 2, floorY - 7, dx + 3, floorY, '#8b8d96'); b.rect(dx + 27, floorY - 7, dx + 28, floorY, '#8b8d96'); b.rect(dx + 10, floorY - 16, dx + 20, floorY - 9, '#1e1d29'); b.rect(dx + 11, floorY - 15, dx + 19, floorY - 10, night ? '#8fb0ff' : '#6f8fb0'); b.rect(dx + 14, floorY - 9, dx + 16, floorY - 8, '#1e1d29') }
    } else if (o.kind === 'hospital') {
      win(160, 8, 18, 16); lamp(70); lamp(130)
      b.rect(10, 8, 22, 20, '#f3f0e9'); b.rect(15, 10, 17, 18, '#d6574f'); b.rect(12, 13, 20, 15, '#d6574f')
      // bed with a curtain rail and a drip stand
      b.rect(28, 2, 100, 3, '#8b8d96'); for (let x = 28; x < 44; x += 3) b.rect(x, 3, x + 2, 34, '#9fd0cc')
      b.rect(48, floorY - 10, 96, floorY - 6, '#f3f0e9'); b.rect(48, floorY - 14, 56, floorY - 10, '#dfe6ee'); b.rect(56, floorY - 10, 96, floorY - 7, '#8fc0e8')
      b.rect(48, floorY - 6, 49, floorY, '#8b8d96'); b.rect(95, floorY - 6, 96, floorY, '#8b8d96')
      b.rect(102, floorY - 30, 103, floorY, '#8b8d96'); b.rect(100, floorY - 30, 106, floorY - 29, '#8b8d96'); b.rect(104, floorY - 29, 107, floorY - 23, '#cfe8f3')
      b.rect(120, 10, 138, 22, '#2a2c3a'); b.line(122, 16, 126, 16, '#7fe3a0'); b.line(126, 16, 128, 12, '#7fe3a0'); b.line(128, 12, 130, 20, '#7fe3a0'); b.line(130, 20, 132, 16, '#7fe3a0'); b.line(132, 16, 136, 16, '#7fe3a0')
    } else if (o.kind === 'shop' || o.kind === 'cafe') {
      win(150, 6, 30, 20); lamp(60); lamp(110)
      const cols = ['#d6574f', '#4f8fd6', '#e3c04f', '#5f9a5a', '#c56fd0', '#d78b55']
      for (let sh = 0; sh < 3; sh++) { const y = 10 + sh * 9; b.rect(6, y, 70, y + 1, '#7a5a3a'); for (let i = 0; i < 12; i++) b.rect(8 + i * 5, y - 5 + (i % 2), 11 + i * 5, y, cols[(i + sh) % 6]) }
      b.rect(6, floorY - 12, 100, floorY - 10, '#a07850'); b.rect(6, floorY - 10, 100, floorY, '#8a5a3a'); b.rect(8, floorY - 8, 98, floorY - 7, '#a07850')
      b.rect(80, floorY - 18, 92, floorY - 12, '#2a2c3a'); b.rect(82, floorY - 17, 90, floorY - 14, '#7fe3a0')
      if (o.kind === 'cafe') { for (let i = 0; i < 4; i++) { b.rect(20 + i * 14, floorY - 15, 25 + i * 14, floorY - 12, '#f3f0e9'); b.blob(22.5 + i * 14, floorY - 18, 1.5, '#e6e8ee', 0.5) } b.rect(76, 4, 110, 12, '#1e1d29'); b.rect(79, 6, 107, 10, '#e3c04f') }
    } else if (o.kind === 'workshop') {
      win(140, 6, 22, 16); lamp(80)
      b.rect(6, 8, 60, 30, '#8a6a4a'); for (let i = 0; i < 6; i++) { b.rect(10 + i * 8, 12, 11 + i * 8, 22, '#3a3a40'); b.rect(9 + i * 8, 11, 12 + i * 8, 13, '#8b8d96') }
      b.rect(6, floorY - 10, 90, floorY - 8, '#7a5a3a'); b.rect(8, floorY - 8, 10, floorY, '#5a3a26'); b.rect(86, floorY - 8, 88, floorY, '#5a3a26')
      b.rect(30, floorY - 14, 44, floorY - 10, '#6b6b75'); b.blob(60, floorY - 13, 3, '#c8642c')
      b.ring(110, 18, 7, 2, '#6b6b75'); for (let a = 0; a < 8; a++) b.pset(110 + Math.round(Math.cos(a) * 9), 18 + Math.round(Math.sin(a) * 9), '#6b6b75')
    } else if (o.kind === 'studio') {
      win(10, 6, 30, 22); lamp(120)
      b.line(60, floorY, 70, floorY - 30, '#7a5a3a'); b.line(80, floorY, 70, floorY - 30, '#7a5a3a'); b.rect(58, floorY - 28, 82, floorY - 12, '#f3f0e9')
      b.blob(66, floorY - 22, 3, '#4f8fd6'); b.blob(74, floorY - 18, 4, '#e3c04f'); b.line(60, floorY - 14, 80, floorY - 24, '#d6574f')
      for (let i = 0; i < 3; i++) { b.rect(100 + i * 22, 8, 116 + i * 22, 22, '#3a3a40'); b.rect(101 + i * 22, 9, 115 + i * 22, 21, ['#c56fd0', '#5f9a5a', '#d78b55'][i]) }
    }
    return { buf: b, ground: floorY + 1 }
  }

  // ---------- childhood places (Phase 2): playground, schoolyard, summer in the countryside, inside the home ----------
  function kidOutdoor(o, W, H, night, winter, r) {
    const base = o.kind === 'summer-camp' ? 'ger-steppe' : o.kind === 'playground' && o.ger ? 'ger-district' : 'none'
    const s = scene({ kind: base, seed: o.seed, night, winter, w: W, h: H, horse: o.kind === 'summer-camp', homeX: 0.05 })
    const b = s.buf, g = s.ground
    if (o.kind === 'playground') {
      if (!o.ger) {
        // two khrushchyovka blocks behind the yard
        for (const [bx, bw] of [[2, 36], [154, 36]]) {
          const st = ramp(3, 30, 0.12, night ? 0.25 : 0.5, night ? 0.38 : 0.74, 10)
          b.rect(bx, g - 34, bx + bw, g, st[1]); b.rect(bx, g - 34, bx + 2, g, st[0])
          for (let fy = g - 31; fy < g - 4; fy += 6) for (let fx = bx + 4; fx < bx + bw - 4; fx += 7) b.rect(fx, fy, fx + 3, fy + 3, night ? (r() < 0.5 ? '#e9c46a' : '#2a2c3a') : '#6f8fb0')
        }
      }
      // swings
      const sx = 40
      b.line(sx, g, sx + 6, g - 20, '#c8642c'); b.line(sx + 12, g, sx + 6, g - 20, '#c8642c'); b.line(sx + 34, g, sx + 40, g - 20, '#c8642c'); b.line(sx + 46, g, sx + 40, g - 20, '#c8642c')
      b.rect(sx + 6, g - 21, sx + 40, g - 20, '#4f8fd6')
      for (const cx of [sx + 16, sx + 28]) { b.line(cx, g - 20, cx, g - 7, '#8b8d96'); b.line(cx + 4, g - 20, cx + 4, g - 7, '#8b8d96'); b.rect(cx, g - 7, cx + 4, g - 6, '#d6574f') }
      // slide
      const lx = 138
      b.rect(lx, g - 16, lx + 2, g, '#8b8d96'); b.rect(lx + 6, g - 16, lx + 8, g, '#8b8d96'); b.rect(lx, g - 17, lx + 8, g - 16, '#e3c04f')
      for (let k = 0; k < 4; k++) b.rect(lx + 1, g - 14 + k * 4, lx + 7, g - 13 + k * 4, '#6b6b75')
      b.line(lx + 8, g - 16, lx + 24, g - 1, '#e3c04f'); b.line(lx + 8, g - 15, lx + 24, g, '#cf8f20')
      // sandbox
      b.rect(166, g - 3, 186, g, '#a07850'); b.rect(167, g - 2, 185, g, winter ? '#eef2f6' : '#e3d39a')
    } else if (o.kind === 'schoolyard') {
      const st = ramp(4, 15, 0.3, night ? 0.22 : 0.42, night ? 0.36 : 0.7, 12), x = 4
      b.rect(x, g - 40, x + 76, g, st[1]); b.rect(x, g - 40, x + 3, g, st[0]); b.rect(x, g - 42, x + 76, g - 40, st[0])
      for (let f = 0; f < 3; f++) for (let c = 0; c < 8; c++) { const wx = x + 6 + c * 9, wy = g - 36 + f * 11; b.rect(wx, wy, wx + 5, wy + 6, night ? (r() < 0.3 ? '#f0c35a' : '#2a2c3a') : '#8fc0e8'); b.rect(wx + 2, wy, wx + 3, wy + 6, '#f3f0e9') }
      b.rect(x + 32, g - 10, x + 44, g, '#5a3a26'); b.rect(x + 30, g - 12, x + 46, g - 10, st[3])
      // flagpole with a flag in red-blue-red bands (no emblem)
      const fx = x + 92
      b.rect(fx, g - 40, fx + 1, g, '#b8bcc6')
      if (o.mn) { b.rect(fx + 2, g - 39, fx + 6, g - 32, '#c4272f'); b.rect(fx + 6, g - 39, fx + 10, g - 32, '#0f5fb0'); b.rect(fx + 10, g - 39, fx + 14, g - 32, '#c4272f') } else b.rect(fx + 2, g - 39, fx + 14, g - 32, ['#4f8fd6', '#5f9a5a', '#e3c04f'][o.seed % 3])
      // fence
      for (let fx2 = 0; fx2 < W; fx2 += 4) b.rect(fx2, g - 6, fx2 + 1, g, '#6b6b75'); b.rect(0, g - 5, W, g - 4, '#6b6b75')
      if (o.first) for (let k = 0; k < 5; k++) { const bx = 150 + k * 6; b.line(bx, g - 8, bx + (k % 2 ? 1 : -1), g - 24, '#f3f0e9'); b.blob(bx + (k % 2 ? 1 : -1), g - 27, 2.6, ['#d6574f', '#e3c04f', '#4f8fd6', '#5f9a5a', '#c56fd0'][k]) }
    } else {
      // summer in the countryside: a flock beside the ger, a herding pole leaning on it
      const wool = winter ? '#f3f0e9' : '#ece5d3'
      for (let k = 0; k < 9; k++) {
        const fx = 140 + ((r() * 34) | 0) + (k % 3) * 4, fy = g - 4 - ((r() * 8) | 0)
        b.blob(fx, fy, 3.2, k % 4 === 3 ? '#5a4632' : wool); b.rect(fx + 2, fy - 2, fx + 4, fy, k % 4 === 3 ? '#3a2a1e' : '#2a2c3a'); b.rect(fx - 1, fy + 2, fx, fy + 4, '#3a2a1e'); b.rect(fx + 1, fy + 2, fx + 2, fy + 4, '#3a2a1e')
      }
      b.line(48, g, 66, g - 26, '#8a5a3a'); b.line(66, g - 26, 72, g - 28, '#8a5a3a')
      if (!night) b.blob(W * 0.6, H * 0.1, 3, '#f3f0e9', 0.4)
    }
    return { buf: b, ground: g }
  }

  function kidInside(o, W, H, night, winter, r) {
    const b = new P.Buf(W, H), floorY = H - 12
    if (o.kind === 'ger-inside') {
      // felt walls over a lattice (khana), roof poles to the crown (toono), stove in the middle, painted chests at the back
      const felt = ramp(4, 38, 0.25, night ? 0.25 : 0.55, night ? 0.4 : 0.85, 10)
      for (let y = 0; y < floorY; y++) for (let x = 0; x < W; x++) b.pset(x, y, felt[P.band(0.3 + y / floorY * 0.6, 4, x, y)])
      for (let x = -40; x < W + 40; x += 8) { b.line(x, 22, x + 16, floorY, '#a0703a'); b.line(x + 16, 22, x, floorY, '#a0703a') }
      b.rect(0, 20, W, 22, '#c8642c')
      for (let k = -6; k <= 6; k++) b.line(W / 2 + k * 3, 0, W / 2 + k * 18, 20, '#c8642c')
      b.rect(W / 2 - 8, 0, W / 2 + 8, 3, night ? '#1f2440' : '#8fc0e8')
      // stove and chimney
      const sx = 66
      b.rect(sx - 1, 4, sx + 1, floorY - 12, '#3a3a40'); b.line(sx, 4, W / 2, 1, '#3a3a40'); b.rect(sx - 7, floorY - 12, sx + 7, floorY - 2, '#2a2a30'); b.rect(sx - 4, floorY - 9, sx + 4, floorY - 5, night ? '#f0a040' : '#c8642c')
      if (night) b.blob(sx, floorY - 7, 10, '#fff1b8', 0.15)
      // painted chests (orange with blue knots)
      for (const cx of [10, 160]) { b.rect(cx, floorY - 12, cx + 26, floorY, '#d9822b'); b.rect(cx + 1, floorY - 11, cx + 25, floorY - 1, '#e8a03c'); for (let k = 0; k < 3; k++) { b.ring(cx + 5 + k * 8, floorY - 6, 2, 1, '#2f5a9a') } }
      // carpet on the floor
      b.rect(0, floorY, W, H, '#7a4a2a'); for (let x = 0; x < W; x += 6) b.rect(x, floorY + 3, x + 3, floorY + 4, '#c4272f')
    } else {
      // a room in a flat: wallpaper, a rug on the wall (MNG), a window with radiator, a TV and a sofa
      const wp = ramp(4, o.rug ? 35 : 200, 0.18, night ? 0.3 : 0.62, night ? 0.45 : 0.88, 12)
      for (let y = 0; y < floorY; y++) for (let x = 0; x < W; x++) b.pset(x, y, wp[((x >> 2) + (y >> 3)) % 3 ? 2 : 1])
      b.rect(0, floorY - 3, W, floorY, wp[0])
      for (let y = floorY; y < H; y++) for (let x = 0; x < W; x++) b.pset(x, y, ((x >> 4) + (y >> 2)) % 2 ? '#8a5a3a' : '#7a4a2a')
      const wx = 150
      b.rect(wx - 1, 5, wx + 31, 31, '#f3f0e9'); b.rect(wx, 6, wx + 30, 30, night ? '#1f2440' : winter ? '#b8cde0' : '#8fc0e8')
      for (let k = 0; k < 4; k++) { const bh = 6 + ((r() * 12) | 0); b.rect(wx + 2 + k * 7, 30 - bh, wx + 7 + k * 7, 30, night ? '#2a2c3a' : '#9aa6b8'); if (night) b.pset(wx + 4 + k * 7, 30 - bh + 2, '#e9c46a') }
      b.rect(wx + 15, 6, wx + 16, 30, '#f3f0e9')
      b.rect(wx, 34, wx + 30, 40, '#e8e2c8'); for (let k = 0; k < 7; k++) b.rect(wx + 2 + k * 4, 34, wx + 3 + k * 4, 40, '#c8c2a8')
      if (o.rug) { b.rect(10, 4, 70, 30, '#8a1f2a'); b.rect(12, 6, 68, 28, '#b8323a'); b.rect(20, 10, 60, 24, '#e3c04f'); b.rect(24, 13, 56, 21, '#2f5a9a'); for (let k = 0; k < 6; k++) b.pset(26 + k * 6, 17, '#e3c04f') }
      else { b.rect(20, 8, 44, 24, '#f3f0e9'); b.rect(22, 10, 42, 22, '#5f9a5a'); b.blob(32, 16, 4, '#e3c04f') }
      // sofa under the rug, TV on a stand
      b.rect(8, floorY - 12, 72, floorY - 2, '#5a6e8a'); b.rect(8, floorY - 16, 72, floorY - 12, '#4a5e7a'); b.rect(6, floorY - 14, 10, floorY - 2, '#4a5e7a'); b.rect(70, floorY - 14, 74, floorY - 2, '#4a5e7a')
      b.rect(76, floorY - 8, 98, floorY, '#7a5a3a'); b.rect(77, floorY - 22, 97, floorY - 9, '#1e1d29'); b.rect(79, floorY - 20, 95, floorY - 11, night ? '#8fb0ff' : '#4f6f90')
    }
    return { buf: b, ground: floorY + 1 }
  }

  // ---------- moment props: drawn over a home scene to mark a big year ----------
  // kind: wedding | graduation | newborn | abroad | business | retire | study | home
  function moment(b, kind, ground, seed, night) {
    const W = b.w, r = R(seed ^ 0x9e37)
    if (kind === 'wedding') {
      // bunting of khadag-blue and festive flags across the sky, an arch of flowers over the row
      for (let x = 4; x < W - 4; x += 6) { const y = 6 + Math.round(Math.sin(x / 18) * 2); b.poly([[x, y], [x + 4, y], [x + 2, y + 4]], ['#4f8fd6', '#e3c04f', '#d6574f', '#f3f0e9'][(x / 6) % 4 | 0]) }
      b.line(4, 6, W - 4, 6, '#8a7a6a')
      const ax = Math.round(W * 0.6)
      for (let a = 0; a <= 20; a++) { const t = Math.PI * (a / 20), x = ax + Math.cos(t) * 26, y = ground - 18 - Math.sin(t) * 14; b.blob(x, y, 1.6, a % 3 ? '#e8a0b4' : '#f3f0e9') }
    } else if (kind === 'graduation') {
      // caps thrown high, one with a tassel
      for (let i = 0; i < 4; i++) {
        const x = Math.round(W * (0.45 + i * 0.12) + r() * 6), y = 8 + (r() * 10 | 0)
        b.rect(x - 3, y, x + 4, y + 1, '#1e1d29'); b.rect(x - 1, y + 1, x + 2, y + 3, '#1e1d29'); b.line(x + 3, y + 1, x + 4, y + 4, '#e3c04f')
      }
    } else if (kind === 'newborn') {
      // a pram beside the family and a little star
      const x = W - 24, y = ground
      b.rect(x, y - 8, x + 11, y - 3, '#8fb7d9'); b.poly([[x, y - 8], [x + 5, y - 13], [x + 5, y - 8]], '#6f97bd')
      b.blob(x + 2, y - 1, 1.6, '#3a3a40'); b.blob(x + 9, y - 1, 1.6, '#3a3a40'); b.line(x + 11, y - 8, x + 14, y - 12, '#3a3a40')
      b.blob(W * 0.62, 10, 1.4, '#fff1b8'); b.pset(Math.round(W * 0.62), 7, '#fff1b8'); b.pset(Math.round(W * 0.62), 13, '#fff1b8')
    } else if (kind === 'abroad') {
      // a plane with a contrail and a suitcase by the door
      const px = Math.round(W * (0.55 + r() * 0.2)), py = 10
      b.line(px - 40, py + 6, px - 3, py + 1, night ? '#5a5f74' : '#f3f0e9')
      b.rect(px - 3, py, px + 8, py + 2, '#e6e8ee'); b.poly([[px + 1, py], [px + 4, py - 4], [px + 5, py]], '#c9cfe6'); b.poly([[px + 1, py + 2], [px + 4, py + 6], [px + 5, py + 2]], '#c9cfe6'); b.rect(px - 3, py - 2, px - 1, py, '#d6574f')
      const sx = W - 18
      b.rect(sx, ground - 7, sx + 7, ground, '#b4553d'); b.rect(sx + 2, ground - 9, sx + 5, ground - 8, '#3a3a40'); b.rect(sx, ground - 4, sx + 7, ground - 3, '#8a3d2c')
    } else if (kind === 'business') {
      // a striped awning and a sign: the shop
      const x = W - 26
      b.rect(x, ground - 16, x + 18, ground, '#d9c7a8'); b.rect(x + 3, ground - 10, x + 9, ground - 2, '#6f8fb0'); b.rect(x + 11, ground - 9, x + 16, ground, '#5a3a26')
      for (let i = 0; i < 6; i++) b.rect(x - 1 + i * 3, ground - 19, x + 2 + i * 3, ground - 15, i % 2 ? '#f3f0e9' : '#d78b55')
      b.rect(x + 4, ground - 23, x + 14, ground - 20, '#1e1d29'); b.rect(x + 6, ground - 22, x + 12, ground - 21, '#e3c04f')
    } else if (kind === 'retire') {
      // a park bench and a tree
      const x = W - 34
      b.rect(x, ground - 5, x + 14, ground - 4, '#8a5a3a'); b.rect(x, ground - 8, x + 14, ground - 7, '#8a5a3a'); b.rect(x + 1, ground - 4, x + 2, ground, '#5a3a26'); b.rect(x + 12, ground - 4, x + 13, ground, '#5a3a26')
      b.rect(x + 20, ground - 14, x + 22, ground, '#5a3a26'); b.blob(x + 21, ground - 18, 6, night ? '#2f4a36' : '#5f9a5a'); b.blob(x + 19, ground - 20, 4, night ? '#3a5a42' : '#79b46c')
    } else if (kind === 'study') {
      // a stack of books and a desk lamp glow
      const x = W - 24
      b.rect(x, ground - 3, x + 9, ground, '#4f8fd6'); b.rect(x + 1, ground - 6, x + 8, ground - 3, '#d6574f'); b.rect(x, ground - 9, x + 9, ground - 6, '#e3c04f')
      b.blob(x + 14, ground - 12, 3, '#fff1b8', 0.5)
    } else if (kind === 'home') {
      // keys and a ribbon: a home of their own
      const x = W - 26
      b.rect(x, ground - 10, x + 1, ground, '#3a3a40'); b.rect(x + 1, ground - 10, x + 10, ground - 6, '#d6574f'); b.rect(x + 3, ground - 9, x + 8, ground - 7, '#f3f0e9')
      b.ring(x + 14, ground - 7, 2, 1, '#e3c04f'); b.rect(x + 16, ground - 7, x + 20, ground - 6, '#e3c04f')
    }
    return b
  }

  // Line people up on the ground, tallest first like a family photo, the character marked.
  function family(b, ground, x0, members) {
    let x = x0
    for (const m of members) {
      const s = m.kind === 'pet' ? pet(m.pet, m.seed) : person(m)
      b.sprite(s, x, ground - s.h + 1)
      if (m.me) { b.rect(x + Math.floor(s.w / 2) - 1, ground - s.h - 4, x + Math.floor(s.w / 2) + 2, ground - s.h - 3, '#7fe3e0'); b.rect(x + Math.floor(s.w / 2), ground - s.h - 5, x + Math.floor(s.w / 2) + 1, ground - s.h - 2, '#7fe3e0') }
      x += s.w + 1
    }
    return x
  }

  // Portrait: bigger bust for the ID card, 24x24.
  function portrait(o) {
    const b = new P.Buf(24, 24)
    const bg = ramp(3, 200, 0.2, 0.7, 0.85)
    b.rect(0, 0, 24, 24, bg[1]); b.rect(0, 18, 24, 24, bg[0])
    const skin = SKIN[o.skin], hair = HAIR[o.stage === 'elder' ? 'grey' : o.hair]
    const ch = CLOTH_HUES[hash('c' + o.seed) % CLOTH_HUES.length], shirt = ramp(3, ch, 0.45, 0.32, 0.6, 25)
    const F = o.gender === 'female', kid = o.stage === 'baby' || o.stage === 'kid'
    // shoulders
    b.poly([[3, 24], [5, 18], [19, 18], [21, 24]], shirt[1]); b.poly([[3, 24], [5, 18], [8, 18], [7, 24]], shirt[0])
    b.rect(10, 17, 14, 19, skin[0])
    // face
    const fy = kid ? 6 : 4, fh = kid ? 11 : 13
    b.rect(6, fy, 18, fy + fh, skin[1]); b.rect(6, fy + fh - 2, 18, fy + fh, skin[0]); b.rect(17, fy + 2, 18, fy + fh - 2, skin[0])
    b.rect(5, fy + 5, 6, fy + 8, skin[0]); b.rect(18, fy + 5, 19, fy + 8, skin[0]) // ears
    // hair
    b.rect(5, fy - 2, 19, fy + 3, hair[1]); b.rect(6, fy - 3, 18, fy - 1, hair[1]); b.rect(7, fy - 3, 11, fy - 2, hair[2])
    b.rect(5, fy + 1, 7, fy + 5, hair[1]); b.rect(17, fy + 1, 19, fy + 4, hair[0])
    if (F && o.stage !== 'elder') { b.rect(4, fy + 2, 7, fy + fh + 3, hair[1]); b.rect(17, fy + 2, 20, fy + fh + 3, hair[0]) }
    if (o.stage === 'elder' && F) { b.blob(12, fy - 3, 3, hair[1]) }
    // eyes, brows, mouth
    const ey = fy + 6
    b.rect(8, ey, 10, ey + 2, '#1e1d29'); b.rect(14, ey, 16, ey + 2, '#1e1d29'); b.pset(8, ey, '#ffffff'); b.pset(14, ey, '#ffffff')
    b.rect(8, ey - 2, 11, ey - 1, hair[0]); b.rect(13, ey - 2, 16, ey - 1, hair[0])
    b.rect(10, ey + 5, 14, ey + 6, ramp(1, 5, 0.45, 0.42, 0.42)[0])
    if (!kid) b.pset(12, ey + 3, skin[0])
    if (kid || o.stage === 'teen') { b.pset(7, ey + 3, '#e39b8c'); b.pset(16, ey + 3, '#e39b8c') }
    if (o.stage === 'elder') { b.rect(7, ey - 1, 17, ey, '#8b8d96'); b.pset(11, ey + 1, '#8b8d96'); b.pset(12, ey + 1, '#8b8d96') } // glasses
    return b
  }

  return { person, pet, scene, place, family, portrait, moment, lookFor, hash, R }
}

export default make
