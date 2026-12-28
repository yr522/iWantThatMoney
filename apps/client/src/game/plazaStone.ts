import * as THREE from 'three';

// Bake the relief into vertex colours once. TownLight applies the current hour and street lamps on top.
export class PlazaStone {
  private positions:number[]=[];
  private colors:number[]=[];
  private readonly normal=new THREE.Vector3();
  private readonly light=new THREE.Vector3(-.53,.76,.38).normalize();

  part(geometry:THREE.BufferGeometry, color:number, shine=0) {
    const {position,normal}=geometry.attributes;
    const base=new THREE.Color(color);
    const indices=geometry.index;
    for(let j=0;j<(indices?.count??position.count);j++){
      const i=indices?indices.getX(j):j;
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const n=this.normal.fromBufferAttribute(normal,i);
      const key=Math.max(0,n.dot(this.light));
      const gloss=shine*Math.pow(Math.max(0,-n.x*.32+n.y*.54+n.z*.78),12);
      const value=.44+.68*key+.12*n.y;
      this.positions.push(x,y,z);
      this.colors.push(base.r*value+gloss,base.g*value+gloss*.88,base.b*value+gloss*.63);
    }
    geometry.dispose();
  }

  geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    return g;
  }
}
