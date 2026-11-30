import {test} from 'node:test';
import assert from 'node:assert/strict';
import {promptTile} from '../src/input-prompts.ts';

// Indices verified against the glyphs in Kenney Input Prompts Pixel tilemap_packed.png.
test('movement and menu keys map to their own keyboard caps',()=>{
  const tile=(k:string)=>promptTile(k)?.tile;
  assert.deepEqual(['W','A','S','D'].map(tile),[358,392,393,394]);
  assert.deepEqual(['↑','→','↓','←'].map(tile),[438,439,440,441]);
  assert.deepEqual(['arrow_up','w','Escape','空格'].map(tile),[438,358,289,507]);
  assert.deepEqual(promptTile('Enter'),{tile:372,columns:2,rows:2});
  assert.equal(promptTile('Space')?.columns,3);
  assert.equal(new Set('QWERTYUIOPASDFGHJKLZXCVBNM'.split('').map(tile)).size,26);
});
