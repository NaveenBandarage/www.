import {
  InstancedBufferAttribute,
  InstancedMesh,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import { Sketch, paper, pen, print, random } from "./ink";

const stripe = "#f06c33",
  dark = "#58423d",
  cast = "#4c525e";

// A stream of soft, irregular lobes, drawn in one pass. Offset the phase
// rather than the origin, so new puffs always start at the open pipe.
function plume(seed: number) {
  const rand = random(seed),
    count = 29;
  const geo = new SphereGeometry(1, 8, 6);
  const attr = [];
  for (let i = 0; i < count; i++)
    attr.push(i / count, rand() * 6.283, rand(), rand());
  geo.setAttribute(
    "puff",
    new InstancedBufferAttribute(new Float32Array(attr), 4),
  );
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      uniform float clock;
      attribute vec4 puff;
      varying float opacity;
      varying float light;
      void main(){
        float life=fract(puff.x+clock*.356);
        float wind=clock*1.78-life*3.8;
        float s=life*life;
        vec3 pos=vec3(-.67*s+.226*sin(wind)*life,
          life*3.15, .21*life*sin(2.56*wind)-.15*s);
        float a=puff.y+sin(wind)*.86+.86*life;
        pos.xz+=vec2(cos(a),sin(a))*(.045+life*.29)*puff.z;
        float size=(.12+.58*life)*(.72+.58*puff.w);
        pos+=position*size*vec3(1.,1.313,.86);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        light=normal.y+.26*normal.x;
        opacity=.39*(1.-smoothstep(.25,.97,life))*smoothstep(0.,.04,life)
              *smoothstep(.4,1.52,-mv.z)*(1.-smoothstep(12.,29.,-mv.z));
      }`,
    fragmentShader: `
      varying float opacity;
      varying float light;
      void main(){
        vec3 tint=light<-.47?vec3(.57,.79,.85):vec3(.942,.977,.932);
        gl_FragColor=vec4(tint,opacity);
        #include <colorspace_fragment>
      }`,
  });
  const puffs = new InstancedMesh(geo, mat, count);
  puffs.frustumCulled = false;
  return puffs;
}

export function vent(s: Sketch, seed: number) {
  s.cylinder([0, 0.012, 0], 1.043, 0.073, cast);
  s.cylinder([0, 0.073, 0], 0.927, 0.076, pen);
  s.cylinder([0, 0.189, 0], 0.75, 0.197, stripe);
  s.cylinder([0, 0.304, 0], 0.574, 0.097, dark);
  for (let k = 0; k < 8; k++) {
    const y = 0.487 + k * 0.247;
    s.cylinder([0, y, 0], 0.411, 0.251, k % 2 ? paper : stripe);
  }
  s.cylinder([0, 2.336, 0], 0.443, 0.122, stripe);
  s.cylinder([0, 2.401, 0], 0.371, 0.021, pen);
  const placard = print("S T E A M", pen, paper, 258, 72);
  for (const k of [-1, 1]) {
    s.box([0, 0.619, k * 0.223], [0.571, 0.227, 0.066], dark);
    s.decal(placard, [0, 0.616, k * 0.267], 0.564, 0.191, [
      0,
      k > 0 ? 0 : Math.PI,
      0,
    ]);
  }
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    s.cylinder(
      [0.321 * Math.cos(a), 0.296, 0.321 * Math.sin(a)],
      0.045,
      0.054,
      cast,
    );
  }
  const steam = plume(seed + 143);
  steam.position.y = 2.397;
  s.group.add(steam);
  return (time: number) => {
    steam.material.uniforms.clock.value = time + seed * 2.472;
  };
}
