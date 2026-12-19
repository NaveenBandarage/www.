import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  type Matrix3,
  Mesh,
  ShaderMaterial,
} from "three";

type Vertex = [x: number, y: number, bend?: number];
type Ink = [r: number, g: number, b: number, a: number];

// One small layer at sky depth. All distances here are visual angles, so
// pitch, FOV and aspect ratio work exactly as they do on the street.
export function flight(uniforms: {
  orientation: { value: Matrix3 };
  wind: { value: number };
  globe: { value: number };
}) {
  const geometry = new BufferGeometry();
  const points: number[] = [],
    colors: number[] = [],
    paths: number[] = [];
  let bearing = 0,
    height = 0,
    speed = 0,
    phase = 0,
    size = 1;
  function vertex([x, y, bend = 0]: Vertex, ink: Ink) {
    points.push(x * size, y * size, bend * size);
    colors.push(...ink);
    paths.push(bearing, height, speed, phase);
  }
  function patch(ink: Ink, ...pts: Vertex[]) {
    for (let i = 2; i < pts.length; i++) {
      vertex(pts[0], ink);
      vertex(pts[i - 1], ink);
      vertex(pts[i], ink);
    }
  }

  // A commuter jet climbing out over the bay. Trail edges spread and fade
  // with distance behind the engines, following the same arc as the fuselage.
  bearing = -0.036;
  speed = 0.043;
  height = 0.092;
  const white: Ink = [1, 0.994, 0.96, 0.95],
    silver: Ink = [0.64, 0.77, 0.86, 0.96],
    slate: Ink = [0.37, 0.48, 0.65, 0.91];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const edge = (index: number, out: number) => {
        const t = index / 22;
        const x = -0.013 - t * 0.34;
        const width = 0.00055 + 0.0042 * t;
        vertex(
          [x, side * (0.0027 + t * 0.004) + width * out],
          [1, 0.992, 0.948, 0.79 * (1 - t) ** 1.7],
        );
      };
      edge(i, -1);
      edge(i, 1);
      edge(i + 1, 1);
      edge(i, -1);
      edge(i + 1, 1);
      edge(i + 1, -1);
    }
  }
  size = 0.00136;
  patch(silver, [-5, 1], [-10, 8], [-8, 8], [3, 1]);
  patch([0.93, 0.31, 0.172, 0.96], [-15, 0], [-17, 5.4], [-15, 5.4], [-10, 0]);
  patch(
    white,
    [-16, 0],
    [-8, 1.73],
    [11, 1.73],
    [15, 0.52],
    [16, -0.39],
    [-9, -0.57],
  );
  patch(slate, [-9, -0.4], [16, -0.34], [13, -1.38], [1, -1.61]);
  patch(silver, [4, 0], [-9, -7], [-11, -7], [-4, 0]);
  patch(slate, [-0.8, -2.1], [2.2, -2.1], [2.2, -3.4], [-1.5, -3.4]);
  patch(white, [-3, 0], [5, 0], [-9, -6.43]);
  patch(slate, [11, 0.8], [13.4, 0.95], [15, 0.15], [11, 0.13]);

  // Flocks alternate a few downstrokes with long, quiet glides. A short
  // lever at the wrist gives the wingtip a delayed, deeper arc.
  for (const [start, level, velocity, count] of [
    [0.274, -0.029, -0.085, 5],
    [-1.42, 0.12, 0.068, 3],
    [2.42, 0.055, -0.062, 6],
  ]) {
    for (let j = 0; j < count; j++) {
      phase = 1 + j * 1.84 + level;
      bearing =
        start + j * Math.sign(-velocity) * 0.042 + 0.012 * Math.sin(phase);
      height = level + 0.044 * Math.sin(phase * 1.32);
      speed = velocity;
      size = 0.012 + 0.004 * Math.cos(phase);
      const feather: Ink = [0.211, 0.285, 0.395, 0.87];
      for (const k of [1, -1]) {
        patch(
          feather,
          [0, -0.11],
          [0.36 * k, 0.074, 0.21],
          [0.45 * k, 0.28, 0.21],
          [0, 0.047],
        );
        patch(
          feather,
          [0.36 * k, 0.074, 0.21],
          [k, 0.17, 0.73],
          [0.45 * k, 0.28, 0.21],
        );
      }
      patch(
        feather,
        [-0.18, 0.01],
        [0.11, 0.06],
        [0.23, -0.063],
        [-0.055, -0.18],
      );
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("pigment", new Float32BufferAttribute(colors, 4));
  geometry.setAttribute("flightPath", new Float32BufferAttribute(paths, 4));
  const material = new ShaderMaterial({
    uniforms: {
      orientation: uniforms.orientation,
      wind: uniforms.wind,
      globe: uniforms.globe,
    },
    vertexShader: /* glsl */ `
      uniform mat3 orientation;
      uniform float wind;
      uniform float globe;
      attribute vec4 flightPath;
      attribute vec4 pigment;
      varying vec4 tint;
      void main(){
        float az=flightPath.x + wind*flightPath.z;
        float h=flightPath.y;
        float phase=flightPath.w;
        vec2 p=position.xy;
        if(phase>0.){
          float glide=smoothstep(-.44,.29,sin(wind*1.26+phase));
          float beat=wind*(15.3+sin(phase)) + phase;
          float wave=sin(wind*.81+phase);
          h+=.028*wave+.017*sin(wind*1.68+phase*.84);
          az+=.01*sin(wind*.9+phase);
          p.y+=position.z*mix(.085,sin(beat-abs(p.x)*41.),glide);
          p.y+=p.x*wave*.32;
        } else {
          h+=.219*sin(az+p.x);
        }
        az+=p.x/cos(h);
        h+=p.y;
        vec3 r=vec3(sin(az)*cos(h),sin(h),-cos(az)*cos(h));
        vec4 clip=projectionMatrix*vec4(r*orientation,1.);
        gl_Position=clip.xyww;
        tint=vec4(pigment.rgb,pigment.a*(1.-smoothstep(0.,.29,globe)));
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 tint;
      void main(){gl_FragColor=tint;}`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  return mesh;
}
