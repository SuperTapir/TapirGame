import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHARACTERS,wrapCharacter,characterUnlocked,availableCharacter} from '../src/characters.ts';
test('score no longer unlocks characters; permanent ownership selects them',()=>{
  assert.deepEqual(CHARACTERS.filter((_,i)=>characterUnlocked(i,999999)).map(c=>c.id),['cat','dog']);
  assert.equal(availableCharacter(2,999999),0);
  assert.equal(availableCharacter(2,0,['fox']),2);
  for(const invalid of [-1,99,NaN])assert.equal(availableCharacter(invalid,99999),0);
});
test('character selection wraps in both directions',()=>{
  assert.equal(CHARACTERS[wrapCharacter(-1)].id,'pig');
  assert.equal(wrapCharacter(CHARACTERS.length),0);
});
test('every playable asset has the complete locomotion and cinematic poses',()=>{
  for(const character of CHARACTERS){
    const bytes=readFileSync(new URL(`../public/assets/kenney/cube-pets/animal-${character.id}.glb`,import.meta.url));
    const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
    assert.ok(gltf.nodes.some((n:{name:string})=>n.name==='body'),character.id);
    for(const name of ['run','idle','gesture-negative']){
      const clip=gltf.animations.find((a:{name:string})=>a.name===name);
      assert.ok(clip,`${character.id}: ${name}`);
      const targets=clip.channels.map((c:{target:{node:number}})=>gltf.nodes[c.target.node].name);
      assert.ok(targets.includes('body')&&targets.includes('leg-front-left'));
    }
  }
});
