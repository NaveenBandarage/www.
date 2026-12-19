import {
  MathUtils,
  BackSide,
  FrontSide,
  Bone,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Matrix4,
  ShaderMaterial,
  Skeleton,
  Sphere,
  SkinnedMesh,
  Uint16BufferAttribute,
  UniformsLib,
  Vector3,
} from "three";
import { R } from "./navigation";

// Horizontal sections of a garment, from bottom to top. Radii are independent
// so the silhouette can be tailored from both the front and side.
type Section = [y: number, rx: number, rz: number, z?: number, x?: number];
type Point = [number, number, number];

export function joint(parent: Bone | Group, x: number, y: number, z: number) {
  const bone = new Bone();
  bone.position.set(x, y, z);
  parent.add(bone);
  return bone;
}

export function figure(root: Group) {
  const bones: Bone[] = [];
  const coverage = { value: 1 };
  const ink: number[] = [],
    colors: number[] = [],
    positions: number[] = [],
    indices: number[] = [],
    weights: number[] = [],
    joints: number[] = [];
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (node instanceof Bone) bones.push(node);
  });

  function form(
    bone: Bone,
    color: string,
    rings: Section[],
    squareness = 1,
    segments = 14,
  ) {
    const index = bones.indexOf(bone);
    const start = positions.length / 3;
    const tint = new Color(color);
    // Tiny details already contain drawn outlines. Avoid growing another
    // silhouette around each eyelash, highlight or fingernail.
    const thickness = MathUtils.smoothstep(
      Math.max(...rings.map(([, x, z]) => Math.min(x, z))),
      0.008,
      0.055,
    );
    const v = new Vector3();
    const rounded = (a: number) =>
      Math.sign(a) * Math.pow(Math.abs(a), squareness);
    for (const [row, [y, rx, rz, z = 0, x = 0]] of rings.entries()) {
      for (let k = 0; k < segments; k++) {
        const t = (k * Math.PI * 2) / segments;
        v.set(
          x + rx * rounded(Math.sin(t)),
          y,
          z + rz * rounded(Math.cos(t)),
        ).applyMatrix4(bone.matrixWorld);
        positions.push(v.x, v.y, v.z);
        ink.push(thickness);
        colors.push(tint.r, tint.g, tint.b);
        joints.push(index, 0, 0, 0);
        weights.push(1, 0, 0, 0);
        const a = start + row * segments + k,
          b = start + row * segments + ((k + 1) % segments);
        if (row)
          indices.push(a - segments, b - segments, a, b - segments, b, a);
        if (k > 0 && k < segments - 1) {
          if (row === 0) indices.push(start, b, a);
          if (row === rings.length - 1) indices.push(a - k, a, b);
        }
      }
    }
  }
  // A continuous strip of ink with a round section, bound to the garment
  // or face so fine lines hold their shape through camera turns.
  function stroke(bone: Bone, color: string, radius: number, points: Point[]) {
    const start = positions.length / 3;
    const index = bones.indexOf(bone);
    const tint = new Color(color);
    const pos = new Vector3(),
      axis = new Vector3(),
      v = new Vector3(),
      n = new Vector3();
    const ref = new Vector3(0, 0, 1);
    const segments = 6;
    for (let i = 0; i < points.length; i++) {
      axis
        .set(...points[Math.min(i + 1, points.length - 1)])
        .sub(v.set(...points[Math.max(i - 1, 0)]))
        .normalize();
      n.crossVectors(axis, ref);
      if (n.lengthSq() < 0.0001) n.set(1, 0, 0);
      n.normalize();
      ref.crossVectors(n, axis);
      for (let k = 0; k < segments; k++) {
        v.copy(n).applyAxisAngle(axis, (2 * Math.PI * k) / segments);
        pos
          .set(...points[i])
          .addScaledVector(v, radius)
          .applyMatrix4(bone.matrixWorld);
        positions.push(pos.x, pos.y, pos.z);
        ink.push(0);
        colors.push(tint.r, tint.g, tint.b);
        joints.push(index, 0, 0, 0);
        weights.push(1, 0, 0, 0);
        const a = start + i * segments + k,
          b = start + i * segments + ((k + 1) % segments);
        if (i) indices.push(a - segments, b - segments, a, b - segments, b, a);
      }
    }
  }
  function oval(
    bone: Bone,
    color: string,
    [x, y, z]: Point,
    [w, h, d]: Point,
    box = 1,
    sides = 12,
  ) {
    const rings: Section[] = [];
    const radius = Math.max(w, h, d);
    const steps = radius < 0.045 ? 2 : radius < 0.096 ? 3 : 4;
    sides = Math.min(sides, steps === 2 ? 8 : steps === 3 ? 10 : 12);
    for (let i = -steps; i <= steps; i++) {
      const angle = (i * 1.52) / steps,
        k = Math.cos(angle) ** box;
      rings.push([
        y + Math.sign(i) * Math.abs(Math.sin(angle)) ** box * h,
        w * k,
        d * k,
        z,
        x,
      ]);
    }
    form(bone, color, rings, box, sides);
  }

  function finish() {
    const geometry = new BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("lineWidth", new Float32BufferAttribute(ink, 1));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
    geometry.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
    geometry.computeVertexNormals();
    // The shadow and outline share the paint buffer but omit small interior
    // details such as irises, seams, buttons and shoelaces.
    const outline = new BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes))
      outline.setAttribute(name, attribute);
    outline.setIndex(indices.filter((i) => ink[i] > 0));
    const skeleton = new Skeleton(bones);
    // All three passes use the same bone texture. The shadow follows individual
    // limbs and curves away from the feet at the radius of the planet.
    for (const pass of ["paint", "ink", "shadow"]) {
      const material = new ShaderMaterial({
        vertexColors: true,
        side:
          pass === "ink"
            ? BackSide
            : pass === "shadow"
              ? DoubleSide
              : FrontSide,
        defines: { [pass.toUpperCase()]: 1 },
        fog: true,
        uniforms: { ...UniformsLib.fog, radius: { value: R }, coverage },
        vertexShader: `
          #include <skinning_pars_vertex>
          #include <fog_pars_vertex>
          varying vec3 tint;
          varying float exposure;
          attribute float lineWidth;
          uniform float radius;
          void main(){
            vec3 transformed=position;
            vec3 objectNormal=normal;
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <skinning_vertex>
            tint=color;
            vec3 up=normalize(modelMatrix[3].xyz);
            vec3 sun=normalize(vec3(.63,.26,-.79));
            vec3 ray=sun-up*dot(sun,up);
            exposure=dot(normalize(mat3(modelMatrix)*objectNormal),normalize(up+ray*.82));
            #ifdef INK
              float tooth=.0084+.0021*sin(dot(position,vec3(98.,41.,53.)));
              float weight=.97+.26*clamp(-exposure,0.,1.);
              transformed+=normalize(objectNormal)*tooth*lineWidth*weight;
            #endif
            vec4 world=modelMatrix*vec4(transformed,1.);
            #ifdef SHADOW
              float height=max(0.,dot(up,world.xyz)-radius);
              world.xyz=normalize(world.xyz-ray*.86*height)*(radius+.017);
            #endif
            vec4 mvPosition=viewMatrix*world;
            gl_Position=projectionMatrix*mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `
          #include <fog_pars_fragment>
          uniform float coverage;
          varying vec3 tint;
          varying float exposure;
          void main(){
            // Screen-door fade. All passes keep the same dots, preserving ink
            // and depth ordering as a bird or walker passes through the lens.
            if (coverage < 1.) {
              float dotMask=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
              if (coverage <= dotMask) discard;
            }
            #ifdef PAINT
              vec3 shade=mix(vec3(.60,.64,.75),vec3(1.),smoothstep(-.19,-.145,exposure));
              shade+=vec3(.08,.069,.039)*smoothstep(.86,.91,exposure);
              gl_FragColor=vec4(tint*shade,1.);
            #elif defined(INK)
              gl_FragColor=vec4(.019,.019,.034,1.);
            #else
              gl_FragColor=vec4(.087,.135,.152,1.);
            #endif
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
      });
      const mesh = new SkinnedMesh(
        pass === "paint" ? geometry : outline,
        material,
      );
      // Conservatively bound the whole animation. Three would otherwise use
      // the first pose for all time, or submit every passerby behind the camera.
      mesh.boundingSphere =
        pass === "shadow"
          ? new Sphere(new Vector3(), 2.92)
          : new Sphere(new Vector3(0, 1.23, 0), 1.84);
      mesh.bind(skeleton, new Matrix4());
      root.add(mesh);
    }
    return skeleton;
  }
  return { form, oval, stroke, finish, coverage };
}
