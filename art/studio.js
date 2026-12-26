// Rendered at build-art time only. The client doesn't ship Three or run a WebGL loop.
import * as T from "/three.module.js";
const canvas = document.createElement("canvas"),
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
renderer.setSize(384, 384);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-2.55, 2.55, 2.55, -2.55, 0.01, 50);
camera.position.set(0, 0.55, 14);
camera.lookAt(0, 0, 0);
scene.add(new T.HemisphereLight(0xfff8fa, 0x927698, 1.65));
for (const [x, y, z, c, i] of [
  [-4, 7, 4, 0xffdfbc, 2.25],
  [3, 4, -3, 0xffb441, 4],
  [4, 0, 2, 0x91bcff, 0.88],
]) {
  const l = new T.DirectionalLight(c, i);
  l.position.set(x, y, z);
  scene.add(l);
}
const ink = 0x1c1624,
  fur = 0x837784,
  light = 0xffe0c6,
  shade = 0x42384a,
  rose = 0xe6877b,
  orange = 0xfa5d15,
  gold = 0xffbc36;
function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
const sphere = new T.SphereGeometry(1, 36, 24);
function mesh(p, c, x, y, z, geo = sphere) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: c,
      roughness: c === gold ? 0.26 : 0.68,
      metalness: c === gold ? 0.32 : 0,
    }),
  );
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
function oval(p, c, x, y, z, a, b, d, angle = 0) {
  const m = mesh(p, c, x, y, z);
  m.scale.set(a, b, d);
  m.rotation.z = angle;
  return m;
}
function tube(p, c, r, pts) {
  const curve = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)));
  return mesh(p, c, 0, 0, 0, new T.TubeGeometry(curve, 18, r, 8, false));
}
function tuft(p, c, x, y, z, w, h, angle, deep = 0.18) {
  const shape = new T.Shape();
  shape.moveTo(-w, 0);
  shape.quadraticCurveTo(-w * 0.75, h * 0.7, w * 0.15, h);
  shape.quadraticCurveTo(w * 0.44, h * 0.45, w, 0);
  shape.quadraticCurveTo(0, -0.32 * h, -w, 0);
  const m = mesh(
    p,
    c,
    x,
    y,
    z,
    new T.ExtrudeGeometry(shape, {
      depth: deep,
      bevelSize: 0.045,
      bevelThickness: 0.05,
      bevelSegments: 4,
    }),
  );
  m.rotation.z = angle;
  return m;
}
const root = group(scene),
  body = group(root, 0, -1.39, 0),
  head = group(root, 0, 0.39, 0.18);
oval(body, shade, 0, 0, 0, 0.87, 0.85, 0.73);
oval(body, fur, 0, 0.1, 0.03, 0.85, 0.88, 0.73);
oval(body, light, 0, 0.01, 0.51, 0.55, 0.68, 0.26);
const ears = [],
  eyes = [],
  arms = [],
  feet = [],
  brows = [],
  tails = [];
for (const s of [-1, 1]) {
  const leg = group(root, 0.56 * s, -1.9, 0.47);
  oval(leg, shade, 0, 0, 0, 0.46, 0.37, 0.5);
  oval(leg, light, 0, -0.08, 0.2, 0.4, 0.28, 0.44);
  for (let j = -1; j <= 1; j++)
    oval(leg, 0xffecd7, j * 0.155, -0.09, 0.54, 0.112, 0.17, 0.105);
  feet.push(leg);
  const arm = group(body, 0.59 * s, 0.33, 0.23);
  oval(arm, shade, 0, -0.32, 0, 0.26, 0.53, 0.32);
  const paw = group(arm, 0, -0.74, 0.08);
  oval(paw, light, 0, 0, 0, 0.34, 0.33, 0.34);
  oval(paw, rose, 0, 0.035, 0.32, 0.145, 0.115, 0.035);
  for (let j = -1; j <= 1; j++)
    oval(
      paw,
      rose,
      j * 0.139,
      -0.134 + Math.abs(j) * 0.05,
      0.29,
      0.067,
      0.07,
      0.035,
    );
  arms.push(arm);
  const ear = group(head, 0.88 * s, 0.69, -0.16);
  tuft(ear, shade, 0, 0, 0, 0.59, 1.01, -s * 0.49, 0.38);
  tuft(ear, rose, 0.012 * s, 0.085, 0.405, 0.371, 0.69, -s * 0.49, 0.06);
  tuft(ear, light, -0.065 * s, 0.09, 0.49, 0.14, 0.34, -s * 0.92, 0.025);
  if (s > 0)
    mesh(
      ear,
      gold,
      0.56,
      0.12,
      0.52,
      new T.TorusGeometry(0.159, 0.044, 10, 32),
    );
  ears.push(ear);
  oval(head, fur, s * 0.89, -0.27, 0.23, 0.51, 0.5, 0.52);
  for (let j = 0; j < 2; j++)
    tuft(
      head,
      fur,
      s * 1.12,
      -0.26 - j * 0.17,
      0.35,
      0.24,
      0.39 - j * 0.08,
      -s * (1.54 + 0.43 * j),
    );
}
oval(head, fur, 0, 0, 0, 1.4, 1.18, 1.09);
oval(head, light, 0, -0.5, 0.61, 0.94, 0.604, 0.466);
for (const s of [-1, 1]) {
  for (let j = 0; j < 2; j++)
    oval(
      head,
      shade,
      1.04 * s,
      -0.174 - j * 0.196,
      0.72,
      0.25,
      0.059,
      0.062,
      s * (0.47 - 0.22 * j),
    );
  const eye = group(head, 0.56 * s, 0.026, 0.975);
  eye.rotation.y = s * 0.36;
  oval(eye, ink, 0, 0, 0, 0.39, 0.436, 0.096);
  oval(eye, 0xffb72b, 0, -0.024, 0.034, 0.322, 0.373, 0.101);
  oval(eye, 0xffe26c, 0, -0.131, 0.077, 0.28, 0.24, 0.069);
  const iris = group(eye);
  oval(iris, ink, 0, 0.019, 0.102, 0.218, 0.327, 0.095);
  oval(iris, 0xffffff, -0.09, 0.154, 0.197, 0.078, 0.096, 0.03);
  oval(iris, 0xffefd6, 0.101, -0.086, 0.195, 0.036, 0.045, 0.021);
  eyes.push({ eye, iris });
  const brow = oval(
    head,
    ink,
    s * 0.596,
    0.472,
    0.915,
    0.38,
    0.081,
    0.089,
    s * 0.27,
  );
  brow.rotation.y = s * 0.35;
  brows.push(brow);
  oval(head, light, 0.245 * s, -0.405, 1.006, 0.36, 0.256, 0.14);
  for (let j = 0; j < 2; j++)
    tube(head, 0xffefda, 0.014, [
      [s * 0.65, -0.42 - j * 0.1, 0.99],
      [s * 1.05, -0.38 - j * 0.15, 1],
      [s * 1.58, -0.34 - j * 0.27, 0.88],
    ]);
}
for (let j = -1; j <= 1; j++)
  tuft(
    head,
    shade,
    j * 0.31,
    0.933,
    0.69,
    0.13,
    0.48,
    Math.PI + j * 0.27,
    0.08,
  );
tuft(head, shade, -0.22, 1, 0.19, 0.23, 0.44, 0.77);
tuft(head, fur, 0.03, 1.04, 0.21, 0.21, 0.42, 0.4);
oval(head, ink, 0, -0.291, 1.16, 0.139, 0.094, 0.069);
oval(head, rose, 0, -0.277, 1.216, 0.096, 0.049, 0.016);
const mouth = group(head, 0, -0.54, 1.09);
oval(mouth, 0x361326, 0, -0.052, 0, 0.19, 0.166, 0.062);
oval(mouth, 0xff8c91, 0, -0.12, 0.052, 0.127, 0.069, 0.027);
for (const s of [-1, 1])
  tube(head, ink, 0.021, [
    [0, -0.383, 1.156],
    [s * 0.025, -0.477, 1.16],
    [s * 0.16, -0.518, 1.15],
    [s * 0.25, -0.462, 1.136],
  ]);
const scarf = group(body, 0, 0.564, 0);
const band = mesh(
  scarf,
  orange,
  0,
  0,
  0,
  new T.TorusGeometry(0.801, 0.205, 18, 48),
);
band.rotation.x = 1.33;
const flap = group(scarf, -0.53, -0.134, 0.8);
tuft(flap, orange, 0, 0, 0, 0.24, 0.81, 2.73);
oval(scarf, orange, -0.53, -0.1, 0.86, 0.25, 0.19, 0.133);
oval(scarf, gold, 0, -0.31, 0.968, 0.197, 0.208, 0.07);
oval(scarf, ink, 0, -0.341, 1.034, 0.08, 0.068, 0.012);
for (const j of [-1, 0, 1])
  oval(
    scarf,
    ink,
    0.083 * j,
    -0.24 - 0.02 * Math.abs(j),
    1.034,
    0.035,
    0.042,
    0.016,
  );
const shades = group(head, 0, 0.077, 1.205);
for (const s of [-1, 1]) {
  oval(shades, ink, s * 0.57, 0, 0, 0.53, 0.4, 0.117, s * 0.145);
  oval(shades, 0x655d87, s * 0.57, 0.024, 0.103, 0.062, 0.3, 0.012, -0.61);
}
tube(shades, gold, 0.041, [
  [-0.19, 0.1, 0.04],
  [0, 0.134, 0.04],
  [0.19, 0.1, 0.04],
]);
let prev = group(body, 0.63, -0.5, -0.47);
for (let i = 0; i < 19; i++) {
  const joint = group(prev, i ? 0.142 : 0, 0, 0);
  oval(
    joint,
    i >= 16 ? light : Math.floor(i / 3) % 2 ? shade : fur,
    0,
    0,
    0,
    0.221,
    0.199,
    0.188,
  );
  tails.push(joint);
  prev = joint;
}
const floor = oval(scene, 0x160e22, 0, -2.29, 0, 1.47, 0.115, 0.74);
floor.material.transparent = true;
floor.material.opacity = 0.38;
const pi = Math.PI;
window.draw = (face, t) => {
  const joy = face === "smug",
    sad = face === "devastated",
    wow = face === "stunned",
    talk = face === "talk";
  const p = t * 2 * pi,
    b = Math.sin(p),
    pulse = (1 - Math.cos(p)) / 2,
    blink = Math.max(0.05, 1 - Math.pow(Math.max(0, Math.cos(p - 1.7)), 65));
  root.position.y = joy ? 0.18 * pulse : 0.032 * b;
  root.rotation.y = 0.14 * Math.sin(p + 0.8);
  head.position.y = 0.39 + 0.061 * b + (wow ? 0.16 : 0) - (sad ? 0.24 : 0);
  head.rotation.z = sad
    ? 0.16 * Math.sin(3 * p)
    : joy
      ? 0.19 * Math.sin(2 * p)
      : 0.118 * b;
  head.rotation.x = sad
    ? 0.23 + 0.06 * Math.sin(4 * p)
    : -0.052 + 0.073 * Math.sin(p * 2);
  head.rotation.y = 0.14 * Math.sin(p + 0.5);
  body.scale.y = 1 + 0.043 * b;
  flap.rotation.z = 0.24 * Math.sin(2 * p);
  shades.visible = joy;
  mouth.scale.y = talk
    ? 0.25 + 0.85 * Math.abs(Math.sin(3 * p))
    : wow
      ? 1.45
      : sad
        ? 0.87 + 0.31 * Math.sin(4 * p)
        : 0.09;
  mouth.scale.x = wow ? 0.7 : 1;
  for (let i = 0; i < 2; i++) {
    const s = 2 * i - 1;
    ears[i].rotation.z =
      s * (sad ? -1.13 : Math.pow(Math.max(0, Math.sin(3 * p + i)), 8) * 0.34);
    eyes[i].eye.scale.y = blink * (wow ? 1.11 : sad ? 0.59 : 0.88);
    eyes[i].iris.position.x = 0.054 * Math.sin(p);
    brows[i].rotation.z = s * (sad ? -0.47 : wow ? -0.1 : 0.32 + 0.12 * b);
    brows[i].position.y = wow
      ? 0.6
      : sad
        ? 0.41
        : 0.47 + 0.048 * Math.sin(p + i);
    arms[i].rotation.z =
      s *
      (wow
        ? 1.98 + 0.19 * b
        : sad
          ? 0.32
          : joy
            ? 1.99 + 0.32 * Math.sin(3 * p)
            : i === 0
              ? 0.54 + 1.5 * pulse + 0.23 * Math.sin(4 * p) * pulse
              : 0.41 + 0.09 * b);
    arms[i].rotation.x = -0.53;
    arms[i].position.z = 0.67;
    feet[i].rotation.z = s * 0.16 * Math.sin(2 * p);
  }
  tails.forEach((j, i) => {
    j.rotation.z = i === 0 ? -0.045 : 0.146 + 0.046 * Math.sin(p - i * 0.29);
    j.rotation.y = 0.046 * Math.cos(p - i * 0.27);
  });
  renderer.render(scene, camera);
  return canvas.toDataURL().split(",")[1];
};
