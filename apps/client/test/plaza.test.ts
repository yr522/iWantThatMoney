import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIELD_MAPS, findFieldPath, followRoute, isFieldSegmentClear } from '@moratorium/shared';
import { PLAZA_GATES, plazaGateAt, townProps } from '../src/game/plazaPaths';
import { fieldMinimapBase } from '../src/game/minimap';

const map=FIELD_MAPS.solaris_plaza;
test('plaza gates pair with the five fields and are marked on the minimap',()=>{
  assert.deepEqual(PLAZA_GATES.map(g=>g.destination).sort(),Object.keys(FIELD_MAPS).filter(id=>id!==map.id).sort());
  const base=fieldMinimapBase(map,0);
  assert.equal(plazaGateAt(0,4),undefined);
  assert.equal(townProps(map).some(p=>p.colliderId==='fountain'),false);
  for(const gate of PLAZA_GATES){
    assert.ok(base.spots.some(p=>p.mark==='passage' && p.x===gate.x && p.z===gate.z));
    assert.ok(readFileSync(new URL('../public/'+gate.tex,import.meta.url)).length>0);
    assert.ok(FIELD_MAPS[gate.destination].props.some(p=>p.tex===gate.tex));
    assert.equal(plazaGateAt(gate.x,gate.z)?.destination, gate.destination);
    assert.equal(plazaGateAt(gate.x+1.6,gate.z),undefined);
  }
});
for(const g of PLAZA_GATES) {
  test(g.destination+' can be reached along the road and by click from both spawns',()=>{
    for(let i=1;i<g.road.length;i++){
      const [x,z]=g.road[i-1], [u,v]=g.road[i];
      assert.ok(isFieldSegmentClear(map,Math.round(x*100),Math.round(z*100),Math.round(u*100),Math.round(v*100)),'segment '+i);
    }
    for(const spawn of [map.spawns.default,map.spawns.fromInn]){
      let at={x:spawn.x/map.units,z:spawn.z/map.units};
      const path=findFieldPath(map,at,g);
      assert.ok(path);
      for(let i=0;i<600 && !plazaGateAt(at.x,at.z);i++) {
        const next=followRoute(map,at,path,map.walkSpeed/30);
        assert.ok(!next.stuck);
        at=next;
      }
      assert.equal(plazaGateAt(at.x,at.z)?.destination,g.destination);
    }
  });
}
