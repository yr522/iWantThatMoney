import type { FieldMapDef, FieldMapId, FieldPropDef } from '@moratorium/shared';

export type LifeDestination = Exclude<FieldMapId, 'solaris_plaza'>;
type Point = readonly [number, number];
type Road = readonly Point[];
export interface PlazaGate extends FieldPropDef {
  destination: LifeDestination;
  road: Road;
}
function gate(destination: LifeDestination, label: string, road: Road): PlazaGate {
  const [x,z] = road[road.length-1];
  return {
    id: 'to-' + destination, destination, road, x, z, label,
    tex: './assets/maps/life-common/gate_' + destination.slice('solaris_'.length) + '.webp',
    height: 3.85, aspect: 1.06, shadowRx: 2, shadowRz: 0.55, occludePlayer: true,
  };
}

// Plan in world metres. The final point is both the visual arch and the walk-in threshold.
const north = (s:number): Road => [[0,-4],[3*s,-7.5],[3.1*s,-10.6],[6.8*s,-12],[12.5*s,-13.2],[15*s,-15],[15*s,-18.4]];
const side = (s:number): Road => [[3*s,1.5],[5*s,1.2],[8*s,0],[13*s,0.25],[17*s,1.2],[19.8*s,1.2]];
export const PLAZA_GATES = [
  gate('solaris_mine', '채굴 광산', north(-1)),
  gate('solaris_lumber', '벌목장', north(1)),
  gate('solaris_fishing', '낚시터', side(-1)),
  gate('solaris_ranch', '구름마루 목장', side(1)),
  gate('solaris_farm', '소셜 농장', [[0,3],[0,19.7]]),
];
export const PLAZA_ROADS: Road[] = [
  [[0,0],[0,-20]],
  ...PLAZA_GATES.map(g => g.road),
  [[-8,-8],[0,-5],[8,-8]],
  [[-13,6.6],[-10.5,8.3],[-6.5,8.3],[0,5.5],[6.5,8.3],[11,8.3],[12.5,6.6]],
  ...[-1,1].map((s): Road => [[10.5*s,0],[10.5*s,8.3]]),
];
export const PLAZA_RADIUS = 6.25;

export function plazaGateAt(x:number,z:number) {
  return PLAZA_GATES.find(g => Math.abs(g.x-x)<1.24 && Math.abs(g.z-z)<0.86);
}

export function townProps(map: FieldMapDef): readonly (FieldPropDef & {destination?: LifeDestination})[] {
  if (map.id!=='solaris_plaza') return map.props;
  return [...map.props.filter(p=>p.colliderId!=='fountain'), ...PLAZA_GATES];
}

// Keep the minimap and the painted streets on the same centre lines.
export function paintStreets(fill:(x:number,z:number,w:number,h:number)=>void) {
  for (let z=-PLAZA_RADIUS; z<PLAZA_RADIUS; z+=0.25) {
    const r=Math.sqrt(PLAZA_RADIUS**2-(z+0.125)**2);
    fill(-r,z,r*2,0.25);
  }
  for (const road of PLAZA_ROADS) for(let i=1;i<road.length;i++) {
    const [x,z]=road[i-1], [u,v]=road[i];
    const n=Math.ceil(Math.hypot(u-x,v-z)*3);
    for(let j=0;j<=n;j++) fill(x+(u-x)*j/n-1,z+(v-z)*j/n-1,2,2);
  }
}
