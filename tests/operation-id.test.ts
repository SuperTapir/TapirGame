import test from 'node:test';
import assert from 'node:assert/strict';
import {createOperationId} from '../src/operation-id.ts';
import {Progression,PROFILE_KEY} from '../src/progression.ts';

function withCrypto(value:unknown,run:()=>void){
  const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
  Object.defineProperty(globalThis,'crypto',{configurable:true,value});
  try{run();}finally{if(original)Object.defineProperty(globalThis,'crypto',original);else Reflect.deleteProperty(globalThis,'crypto');}
}
test('uses native UUID with its receiver',()=>{
  const crypto={randomUUID(){assert.equal(this,crypto);return 'native-id';}};
  withCrypto(crypto,()=>assert.equal(createOperationId(),'native-id'));
});
test('missing or throwing UUID falls back to random bytes with the correct receiver',()=>{
  for(const randomUUID of [undefined,()=>{throw Error('blocked');}]){
    const crypto={randomUUID,getRandomValues(bytes:Uint8Array){assert.equal(this,crypto);bytes.fill(171);return bytes;}};
    withCrypto(crypto,()=>assert.equal(createOperationId(),'ab'.repeat(16)));
  }
});
test('missing or failing crypto still gives distinct IDs within the same millisecond',()=>{
  const now=Date.now,random=Math.random;Date.now=()=>123;Math.random=()=>.5;
  try{
    for(const crypto of [undefined,{},{
      randomUUID(){throw Error('blocked');},getRandomValues(){throw Error('blocked');},
    }]){
      withCrypto(crypto,()=>{
        const ids=Array.from({length:1000},()=>createOperationId());
        assert.ok(ids.every(id=>id.length>0));assert.equal(new Set(ids).size,ids.length);
      });
    }
  }finally{Date.now=now;Math.random=random;}
});
test('fallback IDs support draws, purchases, equip/unequip and idempotent settlement across reload',()=>{
  withCrypto(undefined,()=>{
    const data=new Map<string,string>();
    const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};
    let store=new Progression(storage);
    const runId=createOperationId();store.settle(runId,0,100000,1600);
    store.recruit(1,createOperationId(),()=>.99);
    store.recruit(10,createOperationId(),()=>.99);
    assert.equal(store.profile!.gems,1440);
    const buyId=createOperationId();store.buy('filter',buyId);
    const balance=store.profile!.mora;store.buy('filter',buyId);assert.equal(store.profile!.mora,balance);
    store.equip(['filter'],createOperationId());assert.deepEqual(store.profile!.equipped,['filter']);
    store.equip([],createOperationId());assert.deepEqual(store.profile!.equipped,[]);
    store=new Progression(storage);store.settle(runId,0,100000,1600);
    assert.equal(store.profile!.mora,balance);assert.equal(store.profile!.gems,1440);
    assert.ok(data.get(PROFILE_KEY));
  });
});
