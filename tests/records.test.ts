import test from 'node:test';
import assert from 'node:assert/strict';
import {ScoreRecord} from '../src/records.ts';
import {characterUnlocked,availableCharacter} from '../src/characters.ts';

test('score records stay independent of recruitment ownership',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let stored:string|null=null;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(){return stored;},setItem(_key:string,value:string){stored=value;}}});
  try{
    const record=new ScoreRecord();record.finish(2000);record.finish(2000);
    assert.equal(characterUnlocked(2,record.best),false,'two 2000-point runs do not unlock the 3000-point fox');
    record.finish(3000);
    assert.equal(availableCharacter(2,new ScoreRecord().best),0,'new scores do not unlock recruitment characters');
    assert.equal(availableCharacter(2,0,['fox']),2,'permanent ownership is independent of score');
    record.finish(16000);record.finish(10);
    assert.equal(characterUnlocked(5,new ScoreRecord().best,['pig']),true,'a lower score cannot relock an owned character');
    stored='20000';assert.equal(record.refresh(),20000,'menu refresh sees another tab’s higher score');
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage');}
});

test('personal score record survives reload, cannot regress across tabs, and tolerates unavailable storage',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let stored:string|null=null,blocked=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(){if(blocked)throw Error('blocked');return stored;},setItem(_key:string,value:string){if(blocked)throw Error('blocked');stored=value;}}});
  try{
    const record=new ScoreRecord();assert.deepEqual(record.finish(0),{best:0,newRecord:false,persistent:true});
    assert.deepEqual(record.finish(500),{best:500,newRecord:true,persistent:true});assert.equal(new ScoreRecord().best,500);
    assert.deepEqual(record.finish(200),{best:500,newRecord:false,persistent:true});assert.equal(record.finish(500).newRecord,false);
    stored='900';assert.deepEqual(record.finish(700),{best:900,newRecord:false,persistent:true});assert.equal(stored,'900');
    blocked=true;assert.deepEqual(record.finish(1000),{best:1000,newRecord:true,persistent:false});assert.equal(record.finish(50).best,1000);
    blocked=false;assert.equal(record.finish(1000).persistent,true);assert.equal(stored,'1000');
    for(const corrupt of ['NaN','Infinity','-20','1.25','{"score":99}']){stored=corrupt;assert.equal(new ScoreRecord().best,0);}
    assert.equal(record.finish(Infinity).best,1000);
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage');}
});
