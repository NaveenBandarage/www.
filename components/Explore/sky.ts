import {
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
  Vector3,
} from "three";
import { compactSky, skyURL } from "./skyAssets";
import { flight } from "./flight";
import { R } from "./navigation";

// Project each view ray into the walker's transported frame. A camera
// orbit, a turn to face a neighbor and a change of FOV all see the same sky.
const vertexShader = /* glsl */ `
  varying vec3 ray;
  varying vec2 screen;
  varying vec2 span;
  uniform mat3 orientation;
  void main(){
    screen = position.xy;
    span = screen / vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    ray = orientation * vec3(span,-1.);
    gl_Position = vec4(screen,1.,1.);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 ray;
  varying vec2 screen;
  varying vec2 span;
  uniform sampler2D clouds;
  uniform sampler2D skyline;
  uniform sampler2D cirrus;
  uniform sampler2D harbor;
  uniform float vessels;
  uniform float highCloud;
  uniform float radiusScale;
  uniform vec3 eye;
  uniform vec3 locationOnGlobe;
  uniform float dip;
  uniform float buildings;
  uniform float wind;
  uniform float globe;
  uniform float opacity;

  const float TAU = 6.28318531;

  // Longitude wraps at the back of the panorama. Differentiate the ray
  // instead of the angle to avoid a vertical strip of blurry mip levels.
  float du(vec3 r, vec3 d){
    return (d.z*r.x - d.x*r.z)/(TAU*max(.0001,dot(r.xz,r.xz)));
  }

  // A few short, moving brush marks catch sunlight across the waves.
  // The integral repeat count keeps both sides of the panorama joined.
  float ripples(float u, float depth, float t, float count) {
    float lane=floor(depth);
    float phase=lane*2.4;
    float x=u*count+phase+sin(t+phase)*.4;
    float shape=.318+.176*sin(floor(x)*TAU*19./count+phase+t);
    float width=abs(fract(x)-.5);
    return (1.-smoothstep(shape*.35,shape,width))*
           (1.-smoothstep(.0,.44,abs(fract(depth)-.5)));
  }

  vec3 overhead(){
    // Use angular radius, not a UV circle, so the edge of the atmosphere
    // tracks the planet in both portrait and landscape.
    float limb = max(0.,length(span)*radiusScale-1.);
    float sunlight = smoothstep(-.5,.65, dot(span,vec2(.8,.6)));
    vec3 upper = mix(vec3(.047,.134,.358),vec3(.13,.37,.685),sunlight);
    vec3 blue = mix(upper, vec3(.265,.68,.947),smoothstep(.0,1.,.6-.53*screen.y));
    vec2 uv = vec2(.455+atan(span.x)*.228, (screen.y+1.42)*.419);
    vec3 cloud = texture2D(clouds,uv).rgb;
    float ice = texture2D(cirrus,vec2(uv.x-.2, .45+screen.y*.26)).r;
    blue = mix(blue,vec3(.74,.866,1.),highCloud*ice*.249);
    vec3 topLight = mix(vec3(.45,.69,.894), vec3(1.,.975,.935),min(1.,cloud.g/max(.01,cloud.r)));
    blue = mix(blue,topLight,cloud.r*opacity*.71);
    blue = mix(blue,vec3(.52,.803,.97),exp(-limb*2.54)*.78);
    vec3 rim = mix(vec3(.86,.953,1.),vec3(1.,.96,.803),sunlight);
    blue = mix(blue,rim,exp(-limb*8.52)*.91);
    return blue;
  }

  void main(){
    if (globe>=.68) {
      gl_FragColor=vec4(overhead(),1.);
      return;
    }
    vec3 r = normalize(ray);
    float angle = atan(r.x, -r.z);
    float altitude = asin(clamp(r.y, -.99999, .99999)) + .284;
    float v = clamp(altitude * .963,0.,1.);
    float longitude = .5 + angle/TAU;
    float offset = dot(vec2(-r.z,r.x),locationOnGlobe.xz)/TAU;
    vec2 p = vec2(longitude + offset*.048 - .023*sin(wind*.024), v);
    vec2 dx = vec2(du(r,dFdx(r)),dFdx(v));
    vec2 dy = vec2(du(r,dFdy(r)),dFdy(v));
    // The offline volume render stores coverage, direct + sky irradiance
    // and distance to the cloud bank. The latter two are premultiplied.
    vec3 field = textureGrad(clouds,p,dx,dy).rgb;

    float height = max(altitude,0.);
    float sun = clamp(dot(r,normalize(vec3(.309,.112,-.83))),0.,1.);
    vec3 warm = vec3(1.,.906,.792);
    vec3 horizon = mix(vec3(.875,.938,.98),warm,pow(sun,4.));
    vec3 air = mix(horizon, vec3(.21,.628,.92), smoothstep(-.15,.612,height));
    air = mix(air,vec3(.092,.316,.695),smoothstep(.28,1.46,height));
    vec2 thin = vec2(longitude + .246 - wind*.00022, clamp(altitude*.659,0.,1.));
    float wisps = textureGrad(cirrus,thin,vec2(dx.x,dFdx(thin.y)),vec2(dy.x,dFdy(thin.y))).r;
    air = mix(air,vec3(.997,.983,.97), wisps*.34*highCloud);
    float aureole = .24*pow(sun,13.) + .41*pow(sun,86.) + .33*pow(sun,530.);
    air = mix(air,vec3(1.08,.991,.806),aureole);
    air = mix(air, vec3(1.,1.,.986), smoothstep(.99977,.99985,sun));
    float alpha = field.r;
    float shade = clamp(field.g / max(.005,alpha),0.,1.);
    float depth = clamp(field.b / max(.005,alpha),0.,1.);
    vec3 gray = mix(vec3(.4,.58,.811), vec3(.73,.8,.906),smoothstep(.06,.638,shade));
    vec3 lit = mix(gray, vec3(1.,.993,.952),smoothstep(.5,.969,shade));
    lit=mix(lit,horizon,depth*.62);
    vec3 color = mix(air, lit, alpha * opacity);

    // Each layer meets the actual tangent to the ground. This also works
    // when the view is pushed in by a wall, elevated, or off the shoulder.
    float arc = asin(clamp(dot(r,eye),-.99999,.99999)) + dip;
    float coast = smoothstep(.53,.98,-locationOnGlobe.y);
    float waterline = .065*coast;
    float blockY = clamp((arc-waterline) * mix(1.57,2.72,coast)+.0096,.01,.48);
    vec2 sx = vec2(dx.x, dFdx(blockY)), sy = vec2(dy.x,dFdy(blockY));
    vec4 distant = textureGrad(skyline,vec2(longitude+offset*.17,blockY),sx,sy);
    vec4 nearCity = textureGrad(skyline,vec2(longitude+offset*.38,blockY+.5),sx,sy);
    float haze = pow(sun,9.);
    vec3 mist = mix(vec3(.72,.847,.958), warm, .58*haze);
    float strength = buildings * (1.-coast*.68);
    vec3 farTone = mix(distant.rgb,mist,.42+.14*haze);
    vec3 nearTone = mix(nearCity.rgb,mist,.21+.17*haze);
    color = mix(color,farTone,distant.a*strength);
    color = mix(color,nearTone,nearCity.a*strength);

    // Off Coney Island the blocks retreat across the water. Compress the
    // high cloud texture vertically for thin moving bands of reflected sky.
    if(coast>0.){
      float sea = waterline-arc;
      float shore = smoothstep(0.,.057,sea);
      vec2 wave = vec2(longitude*2.+wind*.0023, .45+sea*4.6+sin(wind*.47)*.008);
      float ripple=textureGrad(cirrus,wave,vec2(dx.x*2.,dFdx(wave.y)),vec2(dy.x*2.,dFdy(wave.y))).r;
      float line=ripples(longitude,sea*154.,wind*1.27,167.);
      float fleck=ripples(longitude,sea*229.+.24,-wind*.92,282.);
      vec3 water = mix(vec3(.564,.769,.838),vec3(.22,.668,.748),shore);
      float glitter = pow(max(0.,dot(r.xz/max(.01,length(r.xz)),normalize(vec2(.309,-.83)))),41.);
      vec2 reflection=vec2(longitude+offset*.17+.003*(line-fleck), clamp(.0096+sea*2.19,.01,.44));
      vec4 reflected=textureLod(skyline,reflection,2.3);
      water=mix(water,reflected.rgb,.39*reflected.a*buildings*(1.-shore));
      water=mix(water,vec3(.942,.98,1.),ripple*.86+.15*glitter);
      water=mix(water,vec3(1.,.94,.73),glitter*(.38+.62*smoothstep(.26,.46,ripple)));
      water-=vec3(.058,.074,.041)*fleck;
      water=mix(water,vec3(.981,.996,.992),line*(.239+.612*glitter));
      color = mix(color,water,smoothstep(0.,.31,coast)*smoothstep(-.001,.001,sea));
      vec2 route=vec2(longitude+offset*.31-wind*.00123,.45-sea*13.58);
      vec4 boat=textureGrad(harbor,route,vec2(dx.x,dFdx(route.y)),vec2(dy.x,dFdy(route.y)));
      float hull=smoothstep(.37,.93,coast)*vessels;
      vec4 wake=textureLod(harbor,vec2(route.x+.0018*(line-fleck),.49-route.y),1.14);
      color=mix(color,wake.rgb,wake.a*hull*.235*smoothstep(.01,.023,sea));
      color=mix(color,mix(boat.rgb,mist,.23),boat.a*hull);
    }
    if (globe>.05) color=mix(color,overhead(),smoothstep(.05,.68,globe));
    gl_FragColor=vec4(color,1.);
  }
`;

export function citySky(
  invalidate: () => void,
  loader = new TextureLoader(),
  compact = window.matchMedia(compactSky).matches,
) {
  const orientation = new Matrix3();
  const inverse = new Quaternion(),
    turn = new Quaternion(),
    view = new Quaternion();
  const unitY = new Vector3(0, 1, 0);
  const temp = new Matrix4();
  const panorama = loader.load(skyURL("clouds", compact), invalidate);
  const skyline = loader.load(skyURL("skyline", compact), invalidate);
  const cirrus = loader.load(skyURL("cirrus", compact), invalidate);
  const harbor = loader.load("/explore/harbor.svg", invalidate);
  for (const layer of [panorama, skyline, cirrus, harbor])
    layer.wrapS = RepeatWrapping;
  const uniforms = {
    orientation: { value: orientation },
    clouds: { value: panorama },
    skyline: { value: skyline },
    cirrus: { value: cirrus },
    harbor: { value: harbor },
    vessels: { value: 0 },
    highCloud: { value: 0 },
    radiusScale: { value: 0 },
    buildings: { value: 0 },
    eye: { value: new Vector3() },
    locationOnGlobe: { value: new Vector3() },
    dip: { value: 0 },
    globe: { value: 0 },
    opacity: { value: 0 },
    wind: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000;
  const flyers = flight(uniforms);
  mesh.add(flyers);
  return {
    mesh,
    // The windows sample this same panorama and camera-to-sky transform.
    daylight: {
      orientation: uniforms.orientation,
      clouds: uniforms.clouds,
      wind: uniforms.wind,
      opacity: uniforms.opacity,
    },
    update(
      camera: PerspectiveCamera,
      basis: Matrix4,
      heading: number,
      map: number,
      dt: number,
    ) {
      inverse.setFromRotationMatrix(basis).conjugate();
      turn.setFromAxisAngle(unitY, heading);
      view.copy(turn).multiply(inverse);
      uniforms.eye.value
        .copy(camera.position)
        .normalize()
        .applyQuaternion(view);
      uniforms.locationOnGlobe.value.setFromMatrixColumn(basis, 1);
      const ratio = Math.max(1, camera.position.length() / R);
      uniforms.dip.value = Math.acos(1 / ratio);
      uniforms.radiusScale.value = Math.sqrt(ratio * ratio - 1);
      view.multiply(camera.quaternion);
      orientation.setFromMatrix4(temp.makeRotationFromQuaternion(view));
      uniforms.globe.value = map;
      flyers.visible = map < 0.29;
      uniforms.wind.value += dt;
      const fade = dt === 0 || map === 1 ? 1 : dt * 4.2;
      if (panorama.image)
        uniforms.opacity.value = Math.min(1, uniforms.opacity.value + fade);
      if (cirrus.image)
        uniforms.highCloud.value = Math.min(1, uniforms.highCloud.value + fade);
      if (harbor.image)
        uniforms.vessels.value = Math.min(1, uniforms.vessels.value + fade);
      if (skyline.image)
        uniforms.buildings.value = Math.min(1, uniforms.buildings.value + fade);
    },
    dispose() {
      panorama.dispose();
      skyline.dispose();
      cirrus.dispose();
      harbor.dispose();
    },
  };
}
