export const particleVertex = /* glsl */ `
attribute vec3 aB;
attribute vec3 aC;
attribute float aR;
uniform float uP, uT, uPR, uD, uK;
uniform vec3 uM, uC;
varying vec3 vC;
varying float vA;

void main() {
  float t1 = clamp((uP - aR * .35) / .65, 0., 1.);
  t1 = t1 * t1 * (3. - 2. * t1);
  float t2 = clamp((uP - 1. - aR * .35) / .65, 0., 1.);
  t2 = t2 * t2 * (3. - 2. * t2);

  vec3 c = aC;
  float r = length(c.xz);
  float an = uT * .4 / (.8 + r * .4);
  float cs = cos(an), sn = sin(an);
  c.xz = mat2(cs, -sn, sn, cs) * c.xz;

  vec3 a = position + vec3(sin(uT * .3 + aR * 40.), cos(uT * .25 + aR * 55.), sin(uT * .2 + aR * 30.)) * .5;
  vec3 b = aB * (1. + .015 * sin(uT * 1.5 + aR * 20.));
  vec3 p = mix(mix(a, b, t1), c, t2);

  vec3 d = p - uM;
  float f = exp(-dot(d, d) * .35);
  p += normalize(d + .0001) * f * .9;

  vec3 e = p - uC;
  float wt = uT - uK;
  float rg = exp(-pow((length(e) - wt * 7.) * 1.1, 2.)) * step(0., wt) * step(wt, 3.5) * (1. - wt / 3.5);
  p += normalize(e + .0001) * rg * 1.6;

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.75 + aR * 2.55) * uPR * (10.5 / -mv.z) * (1. + t2 * .4);

  vec3 scatteredCol = mix(vec3(.52, .58, .68), vec3(.86, .66, .30), smoothstep(.62, .98, aR));
  vec3 col = mix(scatteredCol, vec3(.78, .58, .22), t1);
  col = mix(col, mix(vec3(1., .6, .25), vec3(.45, .65, 1.), smoothstep(0., 6., r)), t2);
  vC = col + rg * .55;
  vA = mix(.52, .95, t1) * (.62 + .38 * aR) * uD * (1. - .28 * t2) + rg * .5 * uD;
}
`;

export const particleFragment = /* glsl */ `
varying vec3 vC;
varying float vA;

void main() {
  float d = length(gl_PointCoord - .5);
  if (d > .5) discard;
  float a = smoothstep(.5, 0., d);
  gl_FragColor = vec4(vC * (.65 + a), a * a * vA * 1.4);
}
`;

export const coreVertex = /* glsl */ `
varying vec3 vN, vV;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const coreFragment = /* glsl */ `
uniform float uI, uS;
varying vec3 vN, vV;

void main() {
  float f = pow(1. - abs(dot(vN, vV)), 2.2);
  vec3 c = mix(vec3(.72, .54, .18), vec3(1., .62, .24), uS);
  gl_FragColor = vec4(c * (f * 1.85 + .25), (f * .92 + .25) * uI);
}
`;
