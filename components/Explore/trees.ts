import {
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  FrontSide,
  Mesh,
  ShaderMaterial,
  UniformsLib,
  Vector3,
} from "three";
import { random, Sketch } from "./ink";

const palettes = [
  ["#295548", "#387961", "#629d67", "#a6bd6c"],
  ["#284e46", "#3a7058", "#53945b", "#91b863"],
  ["#315a54", "#458472", "#6fa673", "#aac771"],
  ["#86505e", "#b76272", "#e99690", "#f8c5a3"],
  ["#77524b", "#a96b43", "#d68f4a", "#eac36a"],
];

// A crown is a small group of irregular volumes. Store the lobe normals and
// mottling on the geometry so the leaves keep their positions as you orbit.
function crown(seed: number) {
  const rand = random(seed);
  const positions: number[] = [],
    leaves: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const dir = new Vector3();
  for (let k = 0; k < 9; k++) {
    const a = k * 2.39996;
    const ring = k > 1;
    const x = ring ? Math.cos(a) * (0.88 + 0.17 * rand()) : k * 0.24;
    const y = ring
      ? 3.28 + 0.47 * Math.sin(3.31 * k) + rand() * 0.34
      : 3.37 + k * 0.88;
    const z = ring ? Math.sin(a) * (0.81 + 0.18 * rand()) : 0;
    const radius = ring ? 0.8 + 0.21 * rand() : k === 0 ? 1.39 : 1.02;
    const steps = ring ? 8 : 11,
      cols = 2 * steps;
    const base = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const lat = Math.PI * (i / steps - 0.5);
      for (let j = 0; j <= cols; j++) {
        const angle = (j * 2 * Math.PI) / cols;
        const u = Math.cos(angle) * Math.cos(lat),
          v = Math.sin(lat),
          w = Math.sin(angle) * Math.cos(lat);
        const rough =
          Math.sin(14 * u + 3 * Math.sin(7 * v)) * Math.cos(17 * w + v * 9);
        const r =
          radius *
          (1 +
            0.11 * Math.sin(4 * u + 2 * v) * Math.cos(w * 5) +
            0.063 * rough);
        positions.push(x + u * r, y + 0.88 * v * r, z + w * r);
        dir.set(u + 0.16 * rough, v + 0.11 * rough, w).normalize();
        normals.push(...dir.toArray());
        leaves.push(j / cols, i / steps, k);
        const p = base + (cols + 1) * i + j;
        if (i && j)
          indices.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  g.setAttribute("leaf", new Float32BufferAttribute(leaves, 3));
  g.setIndex(indices);
  return g;
}

function foliage(
  ink: boolean,
  palette: string[],
  clearDepth: { value: number },
) {
  return new ShaderMaterial({
    fog: true,
    side: ink ? BackSide : FrontSide,
    defines: ink ? { OUTLINE: 1 } : {},
    uniforms: {
      ...UniformsLib.fog,
      clearDepth,
      tones: { value: palette.map((hex) => new Color(hex)) },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec3 leaf;
      varying vec3 uvw;
      varying float light;
      void main(){
        vec3 p=position;
        uvw=leaf;
        vec3 up=normalize(modelMatrix[1].xyz);
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 sun=normalize(vec3(.63,.26,-.79));
        float key=dot(n,normalize(up+sun*.57));
        light=key*.42+(p.y-3.15)*.46;
        #ifdef OUTLINE
          p+=.016*normal;
        #endif
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 uvw;
      varying float light;
      uniform vec3 tones[4];
      uniform float clearDepth;
      void main(){
        // The lens can move inside a canopy without hitting the trunk.
        // Feather its nearer leaves and the corresponding ink together.
        #ifdef USE_FOG
          if (vFogDepth < clearDepth+.38) {
            float coverage=smoothstep(clearDepth,clearDepth+.38,vFogDepth);
            vec2 cell=floor(gl_FragCoord.xy);
            float dither=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
            if(coverage<=dither)discard;
          }
        #endif
        #ifdef OUTLINE
          gl_FragColor=vec4(.019,.039,.043,1.);
        #else
          vec2 st=uvw.xy*vec2(29.,15.)+uvw.z;
          float fade=1.-smoothstep(.12,.58,fwidth(st.y));
          float seed=fract(sin(dot(floor(st),vec2(37.1,17.7)))*3281.1);
          vec2 p=fract(st)-.5;
          float veins=abs(p.y-.29*abs(sin(p.x*6.+seed))+.16);
          float b=light+.065*sin(st.x*5.+sin(st.y*4.))+.048*cos(st.y*7.);
          vec3 color=b<-.34?tones[0]:b<.24?tones[1]:b<.85?tones[2]:tones[3];
          if(seed>.72 && abs(p.x)<.33 && veins<.054)
            color=mix(color,seed>.86?tones[3]:tones[0]*.59,fade*.84);
          if(seed<.09 && dot(p,p)<.025)color=mix(color,tones[3],.54*fade);
          gl_FragColor=vec4(color,1.);
        #endif
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
}

export function trees(clearDepth: { value: number }) {
  const forms = [crown(8), crown(92), crown(64)];
  const ink = foliage(true, palettes[0], clearDepth);
  const fill = palettes.map((palette) => foliage(false, palette, clearDepth));
  let index = 0;
  return function tree(s: Sketch, size: number, kind?: number) {
    const i = index++;
    const form = forms[i % forms.length];
    for (const mat of [fill[kind ?? i % 3], ink]) {
      const leaves = new Mesh(form, mat);
      leaves.scale.setScalar(size);
      leaves.rotation.y = i * 2.4;
      s.group.add(leaves);
    }
    // Tapering, leaning trunk with a bent fork and a few short bark strokes.
    const wood = "#72524a",
      tilt = 0.061 * Math.sin(i * 7);
    s.cylinder([0, 0.29 * size, 0], 0.426 * size, 0.74 * size, wood, [
      0,
      0,
      tilt,
    ]);
    s.cylinder(
      [-0.47 * tilt * size, 1.4 * size, 0],
      0.31 * size,
      2.46 * size,
      wood,
      [0, 0, tilt],
    );
    for (const side of [-1, 1]) {
      s.cylinder(
        [(side * 0.37 - tilt) * size, 2.42 * size, 0],
        0.176 * size,
        1.39 * size,
        wood,
        [0.26 * side, 0, -side * 0.62],
      );
      s.stroke(
        [side * 0.093 * size, 0.71 * size, 0.129 * size],
        [side * 0.07 * size, 0.87 * size, 0.15 * size],
        [side * 0.09 * size, 1.09 * size, 0.119 * size],
      );
    }
  };
}
