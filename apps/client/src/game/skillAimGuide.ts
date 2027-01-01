import * as THREE from 'three';
import type { SkillAimArea } from './skillAimArea';

const WAITING_COLOR = 0x9ca3af;
const TARGET_COLOR = 0xffd166;
const EDGE_PX = 3;

const FLOOR_VS = /* glsl */ `
  varying vec2 vPos;
  uniform vec2 halfSize;
  void main() {
    vPos = position.xz * halfSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
/** Fill, a brighter fade toward the far end and an edge of even width, whatever the size. */
const FLOOR_FS = /* glsl */ `
  varying vec2 vPos;
  uniform vec2 halfSize;
  uniform vec3 color;
  uniform float fill;
  uniform float edge;
  uniform bool isRound;
  void main() {
    vec2 inside = halfSize - abs(vPos);
    float depth = isRound ? halfSize.x - length(vPos) : min(inside.x, inside.y);
    if (depth < 0.0) discard;
    float toward = isRound ? 1.0 : 0.55 + 0.45 * (vPos.x / halfSize.x * 0.5 + 0.5);
    float alpha = depth < edge ? 0.95 : fill * toward;
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

class FloorPatch {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(fill: number, edge: number) {
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: FLOOR_VS,
        fragmentShader: FLOOR_FS,
        transparent: true,
        depthWrite: false,
        uniforms: {
          halfSize: { value: new THREE.Vector2(1, 1) },
          color: { value: new THREE.Color() },
          fill: { value: fill },
          edge: { value: edge },
          isRound: { value: true },
        },
      }),
    );
    this.mesh.visible = false;
    this.mesh.userData.noVfxDepth = true;
  }

  show(at: THREE.Vector3, halfX: number, halfZ: number, round: boolean, turn: number, color: number) {
    const { uniforms } = this.mesh.material;
    this.mesh.visible = true;
    this.mesh.position.copy(at);
    this.mesh.rotation.y = turn;
    this.mesh.scale.set(halfX, 1, halfZ);
    uniforms.halfSize.value.set(halfX, halfZ);
    uniforms.isRound.value = round;
    uniforms.color.value.setHex(color);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Floor drawing for a skill being aimed: its area, how far it can be placed, and a mark under everyone it would hit. */
export class SkillAimGuide {
  private readonly area: FloorPatch;
  private readonly reach: FloorPatch;
  private readonly marks: FloorPatch[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly worldScale: number,
    private readonly toWorld: (x: number, y: number, height: number) => THREE.Vector3,
  ) {
    const edge = EDGE_PX * worldScale;
    this.area = new FloorPatch(0.3, edge);
    this.reach = new FloorPatch(0, edge * 0.7);
    scene.add(this.area.mesh, this.reach.mesh);
  }

  update(
    area: SkillAimArea,
    caster: { x: number; y: number },
    targets: readonly { x: number; y: number; bodyRadius: number }[],
    color: number,
    ready: boolean,
  ) {
    const tint = ready ? color : WAITING_COLOR;
    const s = this.worldScale;
    this.area.show(
      this.toWorld(area.center.x, area.center.y, 0.06),
      area.halfLength * s,
      area.halfWidth * s,
      area.shape === 'circle',
      -Math.atan2(area.aim.y, area.aim.x),
      tint,
    );
    if (area.reach !== undefined) this.reach.show(this.toWorld(caster.x, caster.y, 0.05), area.reach * s, area.reach * s, true, 0, tint);
    else this.reach.mesh.visible = false;

    let used = 0;
    for (const t of targets) {
      if (!area.hits(t)) continue;
      let mark = this.marks[used];
      if (!mark) {
        mark = new FloorPatch(0.55, EDGE_PX * s);
        this.marks.push(mark);
        this.scene.add(mark.mesh);
      }
      const r = t.bodyRadius * s + 0.22;
      mark.show(this.toWorld(t.x, t.y, 0.08), r, r, true, 0, ready ? TARGET_COLOR : WAITING_COLOR);
      used += 1;
    }
    for (let i = used; i < this.marks.length; i++) this.marks[i].mesh.visible = false;
  }

  hide() {
    for (const p of [this.area, this.reach, ...this.marks]) p.mesh.visible = false;
  }

  dispose() {
    for (const p of [this.area, this.reach, ...this.marks]) p.dispose();
  }
}
