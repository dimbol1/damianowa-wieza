/**
 * The skies of the high zones. They are drawn small and stretched, so they cost little, and they need no pictures
 * except one of noise. Every sky gets four numbers (`uP`) from the zone data and changes softly with them.
 * No line may be brighter than the edges to land on: `done` keeps everything below that.
 */
const HEAD = `
precision highp float;
varying vec2 outTexCoord;
uniform sampler2D uNoise;
uniform vec2 uSize;
uniform float uTime, uEnergy, uClimax, uRise;
uniform vec4 uP, uFlash;
uniform vec3 uA, uB, uN;
#define TAU 6.2831853
float n1(vec2 p) { return texture2D(uNoise, p).r; }
float n2(vec2 p) { return texture2D(uNoise, p).g; }
float n3(vec2 p) { return texture2D(uNoise, p).b; }
float fbm(vec2 p) { return n1(p) * .62 + n2(p * 2.3 + .37) * .26 + n3(p * 2.9 + .11) * .12; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* Lights of cities. Real stars are drawn in front of the sky, see stars.ts. */
float stars(vec2 p, float cells, float share) {
  vec2 g = p * cells, id = floor(g), f = fract(g) - .5;
  float h = hash(id);
  if (h > share) return 0.;
  vec2 off = (vec2(hash(id + 7.1), hash(id + 3.7)) - .5) * .7;
  float s = h / share;
  return smoothstep(.09 + .1 * s, 0., length(f - off)) * (.45 + .55 * s) * (.75 + .25 * sin(uTime * (1. + 2. * s) + h * 900.));
}
/* x: -0.5 to 0.5 across the screen, y: 0 at the middle of the screen, the same scale. */
vec2 place() { return (outTexCoord - .5) * vec2(1., uSize.y / uSize.x); }
void done(vec3 c) {
  c = c / (1. + max(0., max(c.r, max(c.g, c.b)) - .55) * .9);
  gl_FragColor = vec4(min(c * .94, vec3(.8)) + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
}
`;

/** Above the clouds. uP: height over the sea of clouds, fog around the tower, glow from below, wind. */
const CLOUDS = `
void main() {
  vec2 p = place();
  float t = uTime * (.6 + uP.w), sea = .05 - uP.x * .32 - uRise * .02;
  float up = clamp((p.y - sea) * 1.05, 0., 1.);
  vec3 col = mix(mix(uB * .85, uA * .5, smoothstep(0., .34, up)), uN * 1.1, smoothstep(.2, .95, up));
  /* thin high clouds drawn out by the wind */
  float veil = fbm(vec2(p.x * .35 + t * .004, p.y * 1.5 + .2));
  col += uB * smoothstep(.5, .85, veil) * .34 * smoothstep(0., .2, up) * (1. - .6 * up);
  /* the sea: rows of clouds from the horizon to the feet, each bigger, faster and lit from inside */
  for (int i = 0; i < 7; i++) {
    float k = float(i) / 6., near = k * k, scale = mix(1.5, .3, sqrt(k));
    float base = sea - near * .62 - k * .06, x = p.x * scale + t * (.003 + .012 * near) + k * 3.7;
    float round_ = 1. - abs(2. * fract(x * 7. + 2. * n1(vec2(x, k))) - 1.);
    float bump = n1(vec2(x, k * .61 + .13)) * .62 + n2(vec2(x * 2.6, k * .37)) * .24 + .14 * sqrt(round_);
    float edge = base + (bump - .35) * mix(.05, .42, near + .06);
    float in_ = edge - p.y;
    float body = smoothstep(-.004 - .02 * near, .02 + .03 * near, in_);
    float puff = fbm(vec2(p.x * scale * 1.6 + t * .009 * near + k, p.y * scale * 2.2 + k * 2.3));
    vec3 rim = mix(uB * 1.15 + .12, uA + .25, .35 + .3 * sin(k * 9.)), deep = mix(uA * .42, uN * .7, k * .8);
    vec3 c = mix(rim, deep, smoothstep(0., .1 + .2 * near, in_ + (puff - .5) * (.1 + .3 * near)));
    /* light of the city from below shines through the thin places */
    c += mix(uB, vec3(1., .62, .3), .55) * uP.z * smoothstep(.42, .8, puff) * smoothstep(.02, .22, in_) * (.75 - .2 * k);
    col = mix(col, c, body * (.94 - .1 * near));
  }
  /* inside the cloud nothing is seen but light */
  float f = fbm(vec2(p.x * .7 + t * .01, p.y * .55 - uRise * .12 - t * .02)), g = fbm(vec2(p.x * 1.3 - t * .013, p.y * .9 - uRise * .2));
  vec3 fog = mix(uA * .5, uB * .8 + .06, smoothstep(.25, .8, f * .6 + g * .5));
  col = mix(col, fog, clamp(uP.y * (.72 + .5 * (g - .3)), 0., .97));
  col += (uB + .15) * uClimax * .4 * smoothstep(.7, 0., abs(p.y - sea - .1));
  done(col);
}`;

/** Storm. uP: size of the eye, light inside, how low the clouds hang, wildness. uFlash: strength, seed, place, all over the sky. */
const STORM = `
float bolt(vec2 p, float seed, float x0, float thin) {
  float path = x0 + (n1(vec2(p.y * .55 + seed, seed * 1.7)) - .5) * .5 + (n3(vec2(p.y * .5 + seed, .3)) - .5) * .13;
  return thin / (abs(p.x - path) + thin * .25);
}
void main() {
  vec2 p = place(), eye = vec2(.06 * sin(uTime * .07), .42 - uRise * .012), d = p - eye;
  d.y *= 1.55;
  float r = length(d), a = atan(d.y, d.x), spin = a + (1.6 + uP.w) / (r + .18) + uTime * (.12 + .1 * uP.w);
  float arm = a / TAU;
  float dens = n1(vec2(spin / TAU * 2., log(r + .06) * .5 - uTime * .012)) * .6 + n2(vec2(spin / TAU * 3. + .2, log(r + .06) * .9)) * .28 + n3(vec2(spin / TAU * 2., r * .8)) * .12;
  float open = smoothstep(uP.x * .5 + .02, uP.x * .9 + .2, r);
  vec3 inner = mix(uA * 1.05, uB * .8, smoothstep(0., uP.x + .12, r)) * uP.y;
  vec3 cloud = mix(uN * .5, uB * .16 + vec3(.24, .13, .4), smoothstep(.34, .8, dens));
  /* edges of the arms catch the light of the eye */
  cloud += mix(uA, uB, .4) * uP.y * smoothstep(.5, .74, dens) * smoothstep(.62, .08, r) * .8;
  vec3 col = mix(inner, cloud, open * (.72 + .28 * smoothstep(.3, .6, dens)));
  /* walls of cloud below, with light wandering inside them */
  for (int i = 0; i < 4; i++) {
    float k = float(i) / 3., scale = mix(.9, .35, k), x = p.x * scale + uTime * (.006 + .012 * k) * (i == 1 || i == 3 ? -1. : 1.) + k * 5.1;
    float edge = -.02 - k * .3 + uP.z * .22 + (n1(vec2(x, k * .43)) * .75 + n2(vec2(x * 2.4, k)) * .25 - .5) * (.32 + .2 * k) - uRise * .01;
    float in_ = edge - p.y, puff = fbm(vec2(x * 1.5, p.y * scale * 1.8 + k));
    float inside = smoothstep(.62, .9, n1(vec2(p.x * .4 + k, uTime * .021 + k * .4)));
    vec3 c = mix(uB * .14 + vec3(.25, .14, .4) * (1. - .35 * k), uN * .5, smoothstep(0., .24, in_ + (puff - .5) * .12));
    c += mix(uA, uB, .5) * inside * uP.y * .6 * smoothstep(.4, .75, puff) * smoothstep(0., .1, in_);
    c += vec3(.62, .48, .85) * uFlash.x * .42 * smoothstep(.35, .75, puff);
    col = mix(col, c, smoothstep(-.01, .035, in_));
  }
  /* lightning */
  vec3 white = mix(uA, vec3(1., .93, .85), .65);
  float line = bolt(p, uFlash.y, uFlash.z, .0032) + .45 * bolt(p, uFlash.y + 3.3, uFlash.z + .08, .0018) * step(p.y, .12);
  col += white * min(line, 1.6) * uFlash.x * smoothstep(-.75, -.45, p.y);
  col += vec3(.6, .46, .8) * uFlash.w * uFlash.x * .3 * (.35 + dens);
  col *= 1. - .3 * smoothstep(.3, .55, abs(p.x));
  done(col);
}`;

/** Aurora. uP: how far it has unfolded, size of the waves, share of the second colour, crown of light overhead. */
const AURORA = `
void main() {
  vec2 p = place();
  float up = p.y + .9;
  vec3 col = mix(uN * 1.25 + uA * .07, uN * .55, smoothstep(0., 1.5, up));
  float river = fbm(vec2(p.x * .5 + p.y * .32, p.y * .2 - p.x * .4) + .3);
  col += mix(uA, uB, .7) * smoothstep(.52, .86, river) * .16;
  vec3 light = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float k = float(i), on = clamp(uP.x * 5. - k, 0., 1.);
    if (on <= 0.) continue;
    float t = uTime * (.05 + .013 * k), way = i == 1 || i == 3 ? -1. : 1.;
    float x = p.x * (.42 + .1 * k) + k * 1.9;
    float fold = (n1(vec2(x * .5 + t * .11 * way, k * .27 + t * .03)) - .5) * (.42 + .8 * uP.y) + (n2(vec2(x * .45 - t * .07, k * .4)) - .5) * .13 * uP.y;
    float foot = -.26 + k * .175 + fold - uRise * .008;
    float h = p.y - foot;
    /* folds seen from the side are brighter: rays follow the fold */
    float rays = n2(vec2(x * 2.4 + fold * .7 + t * .13 * way, k * .3)) * .55 + n3(vec2(x * 1.5 + fold + t * .1, .2 + k * .1)) * .45;
    rays = smoothstep(.22, .82, rays);
    float tall = (.26 + .24 * rays + .06 * k) * (.8 + .5 * uP.x);
    float sheet = smoothstep(-.012, .012, h) * exp(-max(h, 0.) / tall * 2.3) * (.35 + .95 * rays);
    sheet += exp(-abs(h) * 60.) * (.25 + .4 * rays);
    float wave = 1. + .22 * sin(p.x * 7. + k * 2. - uTime * 3.089);
    vec3 c = mix(uA, uB, clamp(max(h, 0.) / tall * (.7 + uP.z) + uP.z * .35 * mod(k, 2.), 0., 1.));
    light += c * sheet * on * wave * (.62 - .05 * k);
  }
  /* the crown: rays that meet high above the tower */
  vec2 d = p - vec2(.05, .62);
  float a = atan(d.x, -d.y), r = length(d), crown = smoothstep(.3, .85, n2(vec2(a * .55 + uTime * .004, .3)) * .6 + n3(vec2(a * .4 - uTime * .003, .7)) * .5);
  light += mix(uB, uA, smoothstep(.1, .8, r)) * crown * uP.w * smoothstep(0., .25, r) * exp(-r * 1.7) * 1.1;
  col += light * (1. + .35 * uClimax);
  done(col);
}`;

/** Orbit. uP: height of the sun over the planet, how much of the planet is seen, lights of cities, turn of the view. */
const ORBIT = `
void main() {
  vec2 p = place();
  float turn = uP.w * .5, ca = cos(turn), sa = sin(turn);
  vec2 q = mat2(ca, -sa, sa, ca) * p;
  vec3 col = uN * .5;
  float band = fbm(q * vec2(.35, .8) + .4);
  col += mix(uB, uA, .5) * smoothstep(.5, .9, band) * .1;
  float R = 1.15, top = -.42 + uP.y * .5 - uRise * .006;
  vec2 centre = vec2(0., top - R), d = q - centre;
  float r = length(d), h = r - R;
  vec2 sun = centre + (R + uP.x * .5) * vec2(sin(.16), cos(.16));
  vec2 s = q - sun;
  float far = length(s), risen = smoothstep(-.12, .1, uP.x), low = smoothstep(.55, 0., length(q - centre - R * normalize(sun - centre)));
  /* thin air: a line of fire near the sun, a quiet glow elsewhere */
  float air = exp(-max(h, 0.) * 26.), thin = exp(-abs(h) * 170.);
  vec3 dawn = mix(uB * .55 + uN * .5, uA, low);
  if (h > 0.) {
    float disc = smoothstep(.062, .05, far);
    float rays = .5 + .5 * n2(vec2(atan(s.y, s.x) / TAU * 3., uTime * .006));
    col += (vec3(1., .82, .55) * exp(-far * 7.5) * 1.1 + uA * exp(-far * 2.6) * .5 * (.6 + .6 * rays)) * risen;
    col += vec3(1., .9, .72) * disc * risen;
    col += vec3(1., .8, .6) * exp(-abs(s.y) * 90.) * exp(-abs(s.x) * 3.2) * .55 * risen;
  } else {
    /* the night side turning below: seas, clouds and golden cities */
    float z = sqrt(max(0., R * R - r * r)) / R;
    vec2 map = vec2(d.x / (z + .5), (d.y - R) / (z + .4)) * .8 + vec2(uTime * .0035, 0.);
    float land = fbm(map * .8 + .2), cloud = fbm(map * vec2(1.4, 2.2) + vec2(uTime * .002, .5));
    vec3 ground = mix(uN * .5 + vec3(.02, .02, .05), uN * .9 + uB * .13, smoothstep(.42, .56, land));
    float town = smoothstep(.38, .6, land) * smoothstep(.35, .72, n2(map * 2.1 + .4));
    ground += vec3(1., .72, .36) * uP.z * (town * .22 + town * (stars(map, 60., .75) + stars(map + 3., 95., .7)) * 1.5);
    ground = mix(ground, uB * .2 + uN * .5 + dawn * .35 * low, smoothstep(.56, .9, cloud) * .8);
    float edge = smoothstep(-.26, 0., h);
    col = ground * (.7 + .3 * edge) + dawn * (edge * edge * .55 + low * smoothstep(-.4, 0., h) * .5) * (.25 + .75 * risen);
  }
  col += dawn * (air * .55 * step(0., h) + thin * (.5 + .7 * low)) * (.35 + .75 * risen);
  col += uA * uClimax * .3 * exp(-far * 1.8);
  done(col);
}`;

/** Nebula. uP: thickness of the clouds, light of the young star, ring of an old explosion, mixture of the colours. */
const NEBULA = `
void main() {
  vec2 p = place(), q = p * .4 + vec2(.3, .1 + uRise * .008);
  float t = uTime * .0045;
  vec2 w = vec2(n1(q * .6 + vec2(t, .1)), n1(q * .6 + vec2(.52, -t))) - .5;
  vec2 v = vec2(n1(q * .7 + w * .35 + t), n1(q * .7 - w * .3 + vec2(.21, .7) - t)) - .5;
  float gas = fbm(q * .6 + v * .32), fine = fbm(q * 1.5 + v * .5 + .3), dust = fbm(q * .9 - v * .35 + .6);
  vec3 violet = mix(uA, vec3(.36, .16, .95), .62), col = uN * .45;
  float body = smoothstep(.32 - .16 * uP.x, .86, gas);
  vec3 c = mix(violet * .55, uA, smoothstep(.35, .62, gas + (fine - .5) * .5));
  c = mix(c, uB, smoothstep(.42, .8, fine * .55 + gas * .45 + uP.w * .25 + v.x * .5));
  col += c * body * (.4 + 1.7 * fine * fine);
  /* pillars of dust stand in front of the light */
  col *= 1. - .78 * smoothstep(.52, .78, dust) * smoothstep(.1, .5, body);
  /* a young star lights the gas around it */
  vec2 d = p - vec2(-.16, .3 - uRise * .006);
  float r = length(d);
  col += (mix(uB, vec3(1., .9, .85), .5) * exp(-r * 9.) * 1.1 + uB * exp(-r * 3.4) * .5 * (.5 + fine)) * uP.y;
  col += vec3(1., .9, .9) * uP.y * .5 * (exp(-abs(d.x) * 160.) * exp(-abs(d.y) * 9.) + exp(-abs(d.y) * 160.) * exp(-abs(d.x) * 9.));
  /* the shell of an old explosion, torn into threads */
  vec2 e = (p - vec2(.1, -.02)) * vec2(1., 1.18);
  float a = atan(e.y, e.x) / TAU, shell = length(e) - .36 - .03 * sin(uTime * .1) + (n1(vec2(a * 2., .4 + t)) - .5) * .13;
  float threads = .35 + 1.1 * smoothstep(.35, .8, n2(vec2(a * 4., shell * 1.4 + .2)));
  col += (mix(uA, uB, smoothstep(-.05, .06, shell)) * exp(-abs(shell) * 24.) * threads + vec3(1., .8, .9) * exp(-abs(shell + .01) * 130.) * .5 * threads) * uP.z;
  col += uA * uClimax * .22;
  done(col);
}`;

/** Beyond time. uP: symmetry of the space, size of the black hole, tilt of its ring, strength of the lines. */
const BEYOND = `
float lattice(vec2 p, float folds) {
  float r = length(p), a = atan(p.y, p.x) / TAU * folds;
  a = abs(fract(a + .5) - .5) / folds * TAU;
  vec2 q = r * vec2(cos(a), sin(a));
  float v = 0., size = 1.;
  for (int i = 0; i < 3; i++) {
    q = abs(q) - (.17 + .05 * sin(uTime * .09 + float(i))) * size;
    q = vec2(q.x * .8 - q.y * .6, q.x * .6 + q.y * .8);
    v += .0026 / (abs(min(abs(q.x), abs(q.y))) + .0035) * (1. - .22 * float(i));
    size *= .62;
  }
  return v;
}
void main() {
  vec2 p = place(), c = vec2(0., .24 - uRise * .003), d = p - c;
  float r = length(d), R = uP.y * .5 + .02 * uClimax, slow = sin(uTime * .13);
  /* space bends around the hole */
  vec2 bent = d * (1. - (R * R * 1.9) / (r * r + .0008));
  float turn = uTime * .035 + .25 * R / (r + .1), ct = cos(turn), st = sin(turn);
  vec2 q = mat2(ct, -st, st, ct) * bent;
  float zoom = exp(.35 * slow), folds = floor(uP.x);
  float net = mix(lattice(q * zoom, folds), lattice(q * zoom, folds + 1.), smoothstep(.2, .8, fract(uP.x)));
  float gas = fbm(q * .55 + vec2(uTime * .006, 0.)), hue = .5 + .5 * sin(r * 7. - uTime * .4 + gas * 5.);
  vec3 a = mix(uA, uB, hue), col = uN * .35 + mix(uB, uA, gas) * smoothstep(.42, .9, gas) * .55;
  col += a * net * uP.w * (.5 + .5 * smoothstep(0., .5, r)) * (.6 + .5 * uEnergy);
  /* rings of time run outwards */
  float ring = fract(log(r + .02) * 1.5 - uTime * .11);
  col += mix(uB, uA, hue) * smoothstep(.07, 0., abs(ring - .5)) * .16 * smoothstep(R, R + .3, r);
  /* the hole, the light bent around it, and the ring of fire seen almost from the side */
  float dark = smoothstep(R * 1.02, R * .94, r);
  col *= 1. - smoothstep(R * 2.1, R * .9, r) * .75;
  col = mix(col, vec3(0.), dark);
  float halo = exp(-abs(r - R * 1.13) * 60.) + .35 * exp(-abs(r - R * 1.3) * 22.);
  float ang = atan(d.y, d.x) / TAU, grain = .55 + .75 * n2(vec2(ang * 3. - uTime * .03, r * .9));
  vec3 fire = mix(uB, mix(uA, vec3(1., .94, .82), .45), smoothstep(R * 3.4, R * 1.1, r));
  col += fire * halo * grain * (.9 + .4 * uClimax);
  float lean = .16 + uP.z * .3, tip = -.22 + .1 * slow, cz = cos(tip), sz = sin(tip);
  vec2 k = mat2(cz, -sz, sz, cz) * d;
  float e = length(vec2(k.x, k.y / lean)), ea = atan(k.y / lean, k.x) / TAU;
  float disc = smoothstep(R * 1.25, R * 1.6, e) * smoothstep(R * 3.7, R * 2., e);
  float bands = .4 + 1. * n2(vec2(ea * 2. - uTime * .05, e * 1.7)) * (.5 + n3(vec2(ea - uTime * .06, e * 3.)));
  float front = 1. - dark * step(0., k.y);
  col += fire * disc * bands * front * (.95 + .45 * k.x / (e + .01)) * 1.25;
  done(col);
}`;

/** Glitch: a net that falls into itself. uP: pull of the hole, how far whole rows slide aside, dead cells, warmth of the ground. */
const GLITCH = `
float aside(float row, float n) { return step(.68, hash(vec2(row, n))) * (hash(vec2(n + 3.1, row)) - .5); }
void main() {
  vec2 p = place();
  /* rows of the picture slide aside, each at its own time, and stay there: never a flash */
  float row = floor(p.y * 15. + 40.), t = uTime * .22 + hash(vec2(row, 1.7)) * 3., n = floor(t), e = smoothstep(0., .14, fract(t));
  float off = mix(aside(row, n), aside(row, n + 1.), e) * (.34 + .5 * uClimax) * uP.y;
  p.x += off;
  vec2 c = vec2(.05, .13 - uRise * .006), d = p - c;
  float r = length(d), hole = .085 + .03 * uP.x + .16 * uClimax;
  vec3 col = mix(uN * .75, uN * 1.3 + vec3(.11, .02, .2), smoothstep(.95, -.55, p.y));
  col += mix(uB, uA, .22) * smoothstep(.1, -1.1, p.y) * .12 * uP.w;
  col += mix(uB, vec3(.45, .12, .9), .45) * exp(-r * 3.1) * (.5 + .4 * uClimax);
  /* where this point of the net came from, before the hole pulled it in */
  float pull = .2 + .75 * uP.x + 1.6 * uClimax, far = sqrt(r * r + pull * r * .62), turn = (.75 + uP.x + 1.4 * uClimax) * exp(-far * 1.9), ct = cos(turn), st = sin(turn);
  vec2 q = mat2(ct, -st, st, ct) * d / max(r, .001) * far * 10.5 + vec2(uTime * .035, uTime * .05), f = abs(fract(q) - .5), id = floor(q);
  float thin = .03 * far / max(r, .05), near = smoothstep(hole * .8, hole * 3.4, r);
  vec2 net = smoothstep(vec2(.5 - thin * 1.5), vec2(.5 - thin * .4), f);
  col += (uA * net.x * .24 + uB * net.y * .34) * near * exp(-far * .45) * (1. + .5 * uEnergy);
  /* cells that lost their picture */
  float h = hash(id), dead = step(1. - .16 * uP.z, h) * (.5 + .5 * sin(uTime * .5 + h * 90.));
  col += mix(uA, uB, step(.5, hash(id + 5.))) * dead * .16 * near;
  /* a row that has moved shows its torn edge in both colours */
  float torn = smoothstep(.02, .1, abs(off)), line = fract(p.y * 15.);
  col += (uA * smoothstep(.1, 0., line) + uB * smoothstep(.9, 1., line)) * torn * .1;
  col *= smoothstep(hole * .82, hole * 1.5, r);
  done(col);
}`;

/** Infinity: a kaleidoscope. uP: size of the shards, how fast it turns, light of the shards, light of the golden rings. */
const INFINITY = `
vec3 glass(vec2 q, float seed) {
  vec2 s = vec2(q.x + q.y * .57735, q.y * 1.1547), id = floor(s), f = fract(s);
  float up = step(1., f.x + f.y), e = mix(min(min(f.x, f.y), 1. - f.x - f.y), min(min(1. - f.x, 1. - f.y), f.x + f.y - 1.), up);
  float h = hash(id + up * 17.3 + seed), k = hash(id + up * 5.7 + seed + 9.);
  float lit = h * h * (.62 + .38 * sin(uTime * .35 + h * 50.));
  /* most of the glass is violet and of the second colour, gold is only where the light falls */
  vec3 c = mix(mix(vec3(.4, .17, .95), uB, smoothstep(.4, .95, k)), uA, smoothstep(.8, .97, h));
  return c * (lit * .42 * uP.z + smoothstep(.045, .012, e) * (.12 + .3 * lit));
}
void main() {
  vec2 p = place(), d = p - vec2(0., .13 - uRise * .004);
  float r = length(d), wedge = TAU / 12., turn = uTime * .018 * uP.y, a = abs(mod(atan(d.y, d.x) + turn, wedge) - wedge * .5);
  vec2 q = r * vec2(cos(a), sin(a));
  vec3 col = uN * (.55 + .5 * smoothstep(1., -.2, r));
  float t = uTime * .02 * uP.y, open = 1. - .22 * uClimax;
  /* shards move behind the mirrors, so the pattern is never the same again */
  col += glass(q * uP.x * open + vec2(t, t * .6), 1.) * (.95 * exp(-r * .75));
  col += glass(q.yx * uP.x * .52 * open + vec2(-t * .7, .4 + t * .5), 4.) * .62;
  /* golden rings with six corners run slowly outwards */
  float six = TAU / 6., b = abs(mod(atan(d.y, d.x) - turn * .5, six) - six * .5), ring = r * cos(b), at = fract(log(ring + .03) * 1.7 - uTime * .035 * uP.y - uClimax * .8);
  col += uA * smoothstep(.018 / (ring + .1) * .35 + .012, 0., abs(at - .5)) * uP.w * .36 * smoothstep(.03, .2, r);
  /* the light in the middle */
  float rays = .5 + .5 * n2(vec2(a * 1.4, uTime * .012));
  col += mix(uA, vec3(1., .9, .7), .4) * (exp(-r * 8.) * .75 + exp(-r * 3.4) * .2 * rays) * (1. + 1.1 * uClimax);
  col += mix(uA, uB, smoothstep(.1, .7, r)) * uClimax * .24 * pow(rays, 2.) * exp(-r * 1.2);
  col *= 1. - .28 * smoothstep(.25, 1.15, abs(p.y));
  done(col);
}`;

/** By the index of the zone. The two lowest zones are painted, not computed. */
export const SKIES: Readonly<Record<string, string>> = {
  'sky-clouds': HEAD + CLOUDS,
  'sky-storm': HEAD + STORM,
  'sky-aurora': HEAD + AURORA,
  'sky-orbit': HEAD + ORBIT,
  'sky-nebula': HEAD + NEBULA,
  'sky-beyond': HEAD + BEYOND,
  'sky-glitch': HEAD + GLITCH,
  'sky-infinity': HEAD + INFINITY,
};
export const SKY_NAMES: readonly string[] = Object.keys(SKIES);
