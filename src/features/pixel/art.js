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
    home(b, hx, gy + 1, night, winter, r)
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

  return { person, pet, scene, family, portrait, moment, lookFor, hash, R }
}

export default make
