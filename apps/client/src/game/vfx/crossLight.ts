import * as THREE from 'three';

// Solaris composites in linear space. Keep the amber penumbra below saturation
// and reserve white for the thin spine and the brief contact flash.
export function crossLight() {
  const uniforms = {
    age: { value: 0 }, alpha: { value: 0 }, charge: { value: 0 },
    impact: { value: 0 }, echo: { value: 0 }, travel: { value: 0 },
  };
  function material(fragment: string, additive = true) {
    return new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      // Add light, but accumulate coverage separately for the transparent Solaris target.
      blending: additive ? THREE.CustomBlending : THREE.NormalBlending,
      blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        varying vec3 p, n, eye;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          p = position;
          n = normalMatrix * normal;
          eye = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 p, n, eye;
        uniform float age, alpha, charge, impact, echo, travel;
        const vec3 gold = vec3(1., .46, .07);
        const vec3 pearl = vec3(1., .94, .72);
        float beam(float x) { return 1. / (1. + x*x); }
        void main() {
          ${fragment}
          ${additive ? `
          // Color is warm (red is the brightest channel). Zero energy must leave no dark quad.
          float energy = clamp(gl_FragColor.r, 0., 1.);
          gl_FragColor.rgb /= max(energy, .0001);
          gl_FragColor.a = clamp(gl_FragColor.a * energy, 0., 1.);` : ''}
        }`,
    });
  }

  const metal = material(/* glsl */ `
    vec2 a = abs(p.xy - vec2(0.,100.));
    float d = min(a.x,a.y);
    float rim = pow(1.-clamp(dot(normalize(n),normalize(eye)),0.,1.), 2.5);
    float glint = beam((p.y + p.x*.55 - 90. - 320.*(age+.2))*.12);
    float spine = 1.-smoothstep(.8,2.1,d);
    float face = smoothstep(5.9,6.,abs(p.z));
    vec3 bronze = vec3(.095,.026,.009) + gold * (.15 + rim*.48);
    vec3 enamel = mix(gold*.91, pearl, beam(d*.43));
    enamel *= 1.-.76*beam((d-5.1)*2.1);
    vec3 col = mix(bronze, enamel, face);
    col += glint * pearl * .62 + spine * pearl * (.5+charge+echo) + impact * gold;
    gl_FragColor = vec4(col,alpha);
  `, false);

  // Soft light follows the cross in object space. The thin rays flare at the jewel.
  const aura = material(/* glsl */ `
    vec2 a = abs(p.xy);
    float r = length(a);
    float halo = pow(max(0.,1.-r*2.),3.);
    float star = beam(a.x*90.)*beam(a.y*8.) + beam(a.y*125.)*beam(a.x*6.);
    float spark = (.17+charge*.48+impact+echo*.4)*star;
    float mask = 1.-smoothstep(.36,.5,r);
    gl_FragColor = vec4(gold * halo*(.24+charge*.36) + pearl*spark, alpha*mask);
  `);

  const wake = material(/* glsl */ `
    float h = p.y+.5;
    float x = abs(p.x);
    float ribbons = beam(x*14.) + .27*beam((x-.22)*54.);
    gl_FragColor = vec4(mix(gold,pearl,beam(x*45.)), ribbons*pow(1.-h,2.)*travel);
  `);

  const backing = material(/* glsl */ `
    float r = length(p.xy)*2.;
    gl_FragColor = vec4(.038,.013,.045, .65*alpha*(1.-smoothstep(.58,1.,r)));
  `, false);

  const seal = material(/* glsl */ `
    vec3 ivory = mix(pearl,vec3(1.),.32 + .28*echo);
    gl_FragColor = vec4(ivory,alpha*(.83+.17*impact));
  `);

  // Soft light along the two inscribed circles and the eight radial strokes.
  const sealGlow = material(/* glsl */ `
    vec2 v = p.xy*2.7;
    float r = length(v);
    float rings = beam((r-.975)*16.) + .72*beam((r-.78)*20.);
    float spoke = beam(min(min(abs(v.x),abs(v.y)),abs(abs(v.x)-abs(v.y))*.707)*18.);
    float halo = (.30*rings + .19*spoke)*(1.-smoothstep(.99,1.24,r));
    gl_FragColor = vec4(mix(gold,pearl,.68), halo*alpha*(1.+.45*echo));
  `);

  const wave = material(/* glsl */ `
    vec2 v = p.xy*2.;
    float r = length(v);
    float a = atan(v.y,v.x+.00001);
    float arc = .5+.5*cos(8.*a+age*5.);
    float d = r - .83;
    float edge = max(.035, fwidth(r));
    float crest = .68*beam(d/edge);
    float fringe = .42*beam((d-.069)*36.) * arc;
    float wash = beam(d*10.)*(.17+.32*arc);
    float fade = 1.-smoothstep(.08,.36,age);
    vec3 color = mix(gold,pearl,.38)*(wash+fringe) + pearl*crest;
    color += (impact+.24*echo)*beam(r*3.)*pearl;
    gl_FragColor = vec4(color,fade*(1.-smoothstep(.94,1.,r)));
  `);

  const strike = material(/* glsl */ `
    vec2 a = abs(p.xy);
    float r = length(a);
    float burst = beam(a.x*10.)*beam(a.y*6.) + beam(a.y*60.)*beam(a.x*4.);
    float spike = beam(a.x*108.)*beam(a.y*4.);
    float mask = 1.-smoothstep(.27,.5,r);
    gl_FragColor = vec4(gold*burst + pearl*(spike+burst*.45), mask*(impact*.86+.22*echo));
  `);
  return { uniforms, metal, aura, wake, backing, seal, sealGlow, wave, strike };
}
