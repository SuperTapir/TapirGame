import test from 'node:test';
import assert from 'node:assert/strict';
import {RunHistory,HISTORY_KEY,HISTORY_LIMIT,type RunRecord} from '../src/run-history.ts';
const sample=(id='one',score=100):RunRecord=>({id,startedAt:1793430000000,endedAt:1793430030000,duration:12.5,score,distance:400,fish:8,bestCombo:6,character:'cat',death:'饿坏了'});
function storageTest(fn:(data:Map<string,string>,block:()=>void,unblock:()=>void)=>void){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>();let blocked=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(key:string){if(blocked)throw Error('blocked');return data.get(key)??null;},setItem(key:string,value:string){if(blocked)throw Error('quota');data.set(key,value);}}});
  try{fn(data,()=>{blocked=true;},()=>{blocked=false;});}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage');}
}
test('completed run details survive reload and repeated saves do not duplicate the run',()=>storageTest(data=>{
  data.set('tapir-best-score','9000');const history=new RunHistory();const record=sample();
  assert.equal(history.save(record),true);history.save({...record,score:999});
  assert.deepEqual(new RunHistory().list('recent'),[record]);
  assert.equal(data.get('tapir-best-score'),'9000');
  assert.equal(new RunHistory().list('score')[0].duration,12.5,'active play time is stored separately from wall-clock elapsed time');
}));
test('ranking and recent history use different ordering and sequential tabs preserve one another',()=>storageTest(()=>{
  const a=new RunHistory(),b=new RunHistory();a.save(sample('first',900));b.save({...sample('second',200),endedAt:1793430090000});a.save({...sample('third',900),distance:600});
  assert.deepEqual(b.list('score').map(r=>r.id),['third','first','second']);
  assert.equal(b.list('recent')[0].id,'second');
}));
test('invalid stored rows are ignored, valid rows survive, and storage failures keep session history',()=>storageTest((data,block,unblock)=>{
  for(const malformed of ['broken','null','{}','{"version":1,"runs":{}}']){data.set(HISTORY_KEY,malformed);assert.deepEqual(new RunHistory().list('score'),[]);}
  data.set(HISTORY_KEY,JSON.stringify({version:1,runs:[sample(),null,{...sample('bad'),score:-1},{...sample('bad-time'),endedAt:1},{...sample('infinite'),duration:Infinity}]}));
  const history=new RunHistory();assert.equal(history.list('score').length,1);
  block();assert.equal(history.save(sample('offline',500)),false);assert.equal(history.persistent,false);assert.equal(history.list('score').length,2);
  unblock();assert.equal(history.save(sample('offline',500)),true);assert.equal(new RunHistory().list('recent').length,2);
}));
test('history keeps the newest bounded set and never overwrites the legacy best score',()=>storageTest(data=>{
  const runs=Array.from({length:HISTORY_LIMIT},(_,i)=>({...sample(String(i)),endedAt:1793430030000+i}));
  data.set(HISTORY_KEY,JSON.stringify({version:1,runs}));data.set('tapir-best-score','99999');
  const history=new RunHistory();history.save({...sample('latest'),endedAt:1793430090000});
  assert.equal(history.list('recent').length,HISTORY_LIMIT);assert.equal(history.list('recent')[0].id,'latest');assert.ok(!history.list('recent').some(r=>r.id==='0'));
  assert.equal(data.get('tapir-best-score'),'99999');
}));
