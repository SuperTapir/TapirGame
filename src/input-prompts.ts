// Kenney Input Prompts Pixel 1.0 (CC0): 16px tiles, 1px spacing removed in tilemap_packed.png (34×24).
export const PROMPT_SHEET='/assets/kenney/input-prompts-pixel/tilemap_packed.png';
export const PROMPT_TILE=16,PROMPT_COLUMNS=34;
export type PromptTile={tile:number;columns:number;rows:number};

// Light keyboard caps follow QWERTY rows in the right half of the sheet (columns 17–33);
// indices were read from the glyphs themselves, the left half is gamepad art.
const ROWS:[string,number][]=[['QWERTYUIOP',357],['ASDFGHJKL',392],['ZXCVBNM',427]];
const single=(tile:number):PromptTile=>({tile,columns:1,rows:1});
const TILES:Record<string,PromptTile>={
  ...Object.fromEntries(ROWS.flatMap(([keys,start])=>Array.from(keys,(key,i)=>[key,single(start+i)]))),
  '↑':single(438),'→':single(439),'↓':single(440),'←':single(441),
  Esc:single(289),
  Enter:{tile:372,columns:2,rows:2},
  Space:{tile:507,columns:3,rows:1},
  Tab:{tile:461,columns:2,rows:1},
  PgUp:{tile:499,columns:2,rows:1},
  PgDn:{tile:501,columns:2,rows:1},
};
const ALIASES:Record<string,string>={Escape:'Esc','空格':'Space','↵':'Enter',PageUp:'PgUp',PageDown:'PgDn',arrow_up:'↑',arrow_down:'↓',arrow_left:'←',arrow_right:'→',enter:'Enter',escape:'Esc',space:'Space'};

export function promptTile(key:string):PromptTile|undefined{
  const name=ALIASES[key]??(key.length===1?key.toUpperCase():key);
  return TILES[name];
}
export function promptRect(prompt:PromptTile){
  const column=prompt.tile%PROMPT_COLUMNS,row=Math.floor(prompt.tile/PROMPT_COLUMNS);
  return {x:column*PROMPT_TILE,y:row*PROMPT_TILE,width:prompt.columns*PROMPT_TILE,height:prompt.rows*PROMPT_TILE};
}
