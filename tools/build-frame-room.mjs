import fs from 'node:fs';
const sample=[1,2,3].map(i=>{
  const name='walk'+i+'_woman.png';
  return {name,src:'data:image/png;base64,'+fs.readFileSync(new URL('../apps/client/public/assets/sprites/user-temp/'+name,import.meta.url)).toString('base64')};
});
const html=fs.readFileSync(new URL('./frame-room.html',import.meta.url),'utf8');
fs.writeFileSync(process.argv[2] || 'FrameRoom.html',html.replace('/*SAMPLES*/null',JSON.stringify(sample)));