let sequence=0;
// Local save deduplication only; the final fallback is not a security token.
export function createOperationId():string{
  try{if(typeof globalThis.crypto?.randomUUID==='function')return globalThis.crypto.randomUUID();}catch{}
  try{
    if(typeof globalThis.crypto?.getRandomValues==='function'){
      const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
      return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
    }
  }catch{}
  return `local-${Date.now().toString(36)}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
