import test from 'node:test';
import assert from 'node:assert/strict';
import {MenuCheat} from '../src/menu-cheat.ts';
const sequence=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA','KeyB','KeyA'];
test('only the complete sequence activates, and each new sequence can activate again',()=>{
  const cheat=new MenuCheat();
  for(let i=0;i<2;i++)assert.deepEqual(sequence.map(code=>cheat.press(code)),[...Array(11).fill('pending'),'complete']);
  assert.equal(cheat.press('KeyB'),'idle','ordinary B keeps its music shortcut');
});
test('wrong keys and leaving the menu reset progress; held keys do not advance',()=>{
  const cheat=new MenuCheat();
  cheat.press('ArrowUp');cheat.press('ArrowUp',true);
  assert.equal(cheat.press('ArrowDown'),'idle');
  sequence.slice(0,8).forEach(code=>cheat.press(code));cheat.press('KeyX');
  assert.equal(cheat.press('KeyB'),'idle');
  sequence.slice(0,8).forEach(code=>cheat.press(code));cheat.reset();
  assert.equal(cheat.press('KeyB'),'idle');
  cheat.press('ArrowUp');assert.equal(sequence.map(code=>cheat.press(code)).at(-1),'complete','overlapping prefixes can recover');
});
