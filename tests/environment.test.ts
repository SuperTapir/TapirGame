import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SCENE_ASSETS,sceneAssetRoot} from '../src/assets.ts';
import {ATMOSPHERES,BIOMES,REGION_LENGTH,biomeBlend} from '../src/biomes.ts';
test('every scenery asset and its source license are shipped locally',()=>{
  const names=new Set<string>();
  for(const [pack,models] of Object.entries(SCENE_ASSETS)){
    const root=`public${sceneAssetRoot(pack)}`;
    if(pack==='greek-temple'){const credit=readFileSync(root+'README.md','utf8');assert.match(credit,/Alexandre Thomas/);assert.match(credit,/https:\/\/creativecommons.org\/licenses\/by\/3.0\//);}
    else assert.ok(existsSync(root+'License.txt'));
    for(const name of models){assert.ok(!names.has(name),`duplicate template ${name}`);names.add(name);assert.ok(existsSync(`${root}${name}.glb`),name);}
  }
});
test('all biomes have distinct weather and continuous boundary weights',()=>{
  assert.equal(new Set(Object.values(ATMOSPHERES).map(w=>w.label)).size,5);
  for(const b of BIOMES){const w=ATMOSPHERES[b.id];assert.ok(w.fog[1]>w.fog[0]);assert.ok(existsSync(`public/assets/kenney/particle-pack/${w.texture}.png`));}
  for(let i=1;i<=10;i++){
    const before=biomeBlend(i*REGION_LENGTH-.001),after=biomeBlend(i*REGION_LENGTH);
    assert.equal(before.next.id,after.current.id);assert.ok(before.mix>.999);assert.equal(after.mix,0);
  }
  for(let d=0;d<3000;d+=13){const {mix}=biomeBlend(d);assert.ok(mix>=0&&mix<=1);}
});

test('environment lighting uses the intact source HDR and bounded biome intensities',()=>{
  const hdr=readFileSync('public/assets/polyhaven/kloppenheim_06_1k.hdr');
  assert.equal(createHash('md5').update(hdr).digest('hex'),'d07c687c24e34e66910d8659c137ec9a');
  for(const weather of Object.values(ATMOSPHERES)){assert.ok(weather.environment>0&&weather.environment<=1);assert.ok(weather.fill<weather.sun);}
});
