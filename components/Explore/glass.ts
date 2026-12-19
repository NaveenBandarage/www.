import {
  CanvasTexture,
  Matrix3,
  FrontSide,
  RepeatWrapping,
  SRGBColorSpace,
  type MeshBasicMaterial,
} from "three";
import { type Brush, random, sheet } from "./ink";
import { R } from "./navigation";
import type { citySky } from "./sky";

export type Daylight = ReturnType<typeof citySky>["daylight"];
export type Reflection = ReturnType<typeof streetscape>;

// Paint the view across the street once. This is shared by all the glass on
// the planet, so no reflection camera, second city render or per-frame upload.
export function streetscape(daylight?: Daylight) {
  const texture = new CanvasTexture(
    sheet(1024, 512, (c) => {
      c.scale(2 / 3, 2 / 3);
      const rand = random(3142);
      // Leave the sky transparent above the opposite block.
      for (let i = 0; i < 24; i++) {
        const x = rand() * 1536,
          y = 260 + rand() * 260;
        const w = 35 + rand() * 90;
        c.fillStyle = i % 2 ? "#94b7cd" : "#b4cfdf";
        c.fillRect(x, y, w, 670 - y);
        c.fillRect(x + w * 0.18, y - 25, w * 0.64, 30);
        c.fillStyle = "#eff4f585";
        for (let u = 0; u < w - 5; u += 11) c.fillRect(x + u, y, 3, 670 - y);
      }
      // Water towers, lit apartment windows, store awnings and tree crowns.
      for (let i = 0; i < 8; i++) {
        const x = i * 192,
          y = 635 - (3 + Math.floor(rand() * 5)) * 44;
        const tint = ["#856767", "#a89580", "#677d92", "#9a776d"][i % 4];
        c.fillStyle = tint;
        c.fillRect(x, y, 192, 670 - y);
        c.fillStyle = "#34425a";
        c.fillRect(x - 3, y, 198, 8);
        c.fillRect(x + 23, y - 24, 31, 26);
        if (i % 3 === 1) {
          c.fillRect(x + 89, y - 72, 48, 54);
          c.fillRect(x + 95, y - 20, 6, 21);
          c.fillRect(x + 127, y - 20, 6, 21);
          c.beginPath();
          c.moveTo(x + 85, y - 71);
          c.lineTo(x + 113, y - 86);
          c.lineTo(x + 142, y - 71);
          c.fill();
        }
        for (let v = y + 15; v < 590; v += 44)
          for (let u = x + 11; u < x + 180; u += 37) {
            c.fillStyle = rand() < 0.18 ? "#ffd49a" : "#34455f";
            c.fillRect(u, v, 20, 30);
            c.fillStyle = "#d4c5ad";
            c.fillRect(u - 2, v + 29, 24, 3);
            c.fillStyle = "#34355b66";
            c.fillRect(u, v + 14, 20, 2);
          }
        c.fillStyle = "#30384c";
        c.fillRect(x + 3, 612, 186, 58);
        c.fillStyle = i % 2 ? "#dc7461" : "#489295";
        c.fillRect(x + 6, 602, 180, 16);
        c.fillStyle = "#ffedbe";
        c.fillRect(x + 45, 605, 102, 6);
        if (i % 2) {
          c.fillStyle = "#453e48";
          c.fillRect(x, 546, 8, 124);
          for (let j = 0; j < 25; j++) {
            c.fillStyle = j % 3 ? "#4b7665" : "#83a775";
            c.beginPath();
            c.arc(
              x + rand() * 85 - 42,
              528 + rand() * 57,
              12 + rand() * 23,
              0,
              Math.PI * 2,
            );
            c.fill();
          }
        }
      }
      c.fillStyle = "#a7a4ab";
      c.fillRect(0, 670, 1536, 98);
      c.fillStyle = "#eadfb8";
      c.fillRect(0, 705, 1536, 4);
      c.fillStyle = "#787e90";
      c.fillRect(0, 709, 1536, 59);
    }),
  );
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return { street: texture, daylight };
}

// The alpha channel stores glass coverage. Painting over a pane after this
// step masks trims, signs, blinds and window stickers back out automatically.
export function pane(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  strength = 0.5,
) {
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "rgba(0,0,0," + strength + ")";
  c.fillRect(x, y, w, h);
  c.restore();
}

export function glaze(material: MeshBasicMaterial, reflection: Reflection) {
  material.side = FrontSide;
  material.alphaTest = 0;
  material.onBeforeCompile = (shader) => {
    const { street, daylight } = reflection;
    shader.uniforms.streetView = { value: street };
    shader.uniforms.skyFrame = daylight?.orientation ?? {
      value: new Matrix3(),
    };
    shader.uniforms.skyClouds = daylight?.clouds ?? { value: null };
    shader.uniforms.skyWind = daylight?.wind ?? { value: 0 };
    shader.uniforms.skyFade = daylight?.opacity ?? { value: 0 };
    shader.vertexShader =
      `
      varying vec3 reflectedRay;
      varying vec3 acrossStreet;
      varying float sunset;
    ` +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      #include <project_vertex>
      vec3 vertical=normalize(modelMatrix[1].xyz);
      vec3 viewNormal=normalize(normalMatrix*normal);
      vec3 surface=viewNormal*mat3(viewMatrix);
      vec3 horizontal=normalize(cross(vertical,surface));
      vec3 facing=cross(horizontal,vertical);
      vec3 vertex=(modelMatrix * vec4(transformed,1.)).xyz;
      reflectedRay=reflect(mvPosition.xyz,viewNormal);
      vec3 localRay=reflectedRay*mat3(viewMatrix)*mat3(horizontal,vertical,facing);
      // Intersect the reflected ray with the opposite block twelve metres
      // away. Keep the vertical tangent frame for angled windshields too.
      acrossStreet=vec3(dot(vertex,horizontal),dot(vertex,vertical)-${R.toFixed(1)},0.);
      acrossStreet.xy += 12.0 * localRay.xy/max(0.12,localRay.z);
      acrossStreet.z=-dot(mvPosition.xyz,viewNormal);
      sunset=smoothstep(-0.35,0.78,dot(facing,normalize(vec3(.63,.26,-.79))));
    `,
      );
    shader.fragmentShader =
      `
      uniform sampler2D streetView;
      uniform sampler2D skyClouds;
      uniform mat3 skyFrame;
      uniform float skyWind;
      uniform float skyFade;
      varying vec3 reflectedRay;
      varying vec3 acrossStreet;
      varying float sunset;
    ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec3 wash=mix(vec3(.72,.78,.9),vec3(1.10,1.02,.95),sunset);
      vec3 room=diffuseColor.rgb*wash;
      if (diffuseColor.a<.999) {
        vec2 viewUV=(acrossStreet.xy*21.+vec2(768.,98.))/vec2(1536.,768.);
        vec4 opposite=texture2D(streetView,viewUV);
        vec3 ray=normalize(skyFrame*reflectedRay);
        float level=asin(clamp(ray.y,-.9999,.9999))+.284;
        float longitude=atan(ray.x,-ray.z)/6.2831853+.5;
        vec2 cloudUV=vec2(longitude-.023*sin(skyWind*.024),clamp(level*.963,0.,1.));
        vec3 field=textureLod(skyClouds,cloudUV,1.65).rgb;
        vec3 sky=mix(vec3(.74,.853,.96),vec3(.056,.274,.64),smoothstep(-.03,.86,level));
        float light=smoothstep(.12,.93,field.g/max(.005,field.r));
        vec3 clouds=mix(vec3(.424,.566,.754),vec3(.98,.975,.912),light);
        sky=mix(sky,clouds,field.r*skyFade);
        float sun=max(0.,dot(ray,normalize(vec3(.309,.112,-.83))));
        sky+=vec3(.998,.79,.57)*(.31*pow(sun,24.)+.94*pow(sun,300.));
        vec3 view=mix(sky,opposite.rgb,opposite.a);
        float f=1.-clamp(acrossStreet.z/length(reflectedRay),0.,1.);
        float glass=min(.83,(1.-diffuseColor.a)*(.50+1.34*f*f));
        room=mix(room,view,glass);
      }
      diffuseColor=vec4(room,1.);
    `,
      );
  };
  return material;
}
