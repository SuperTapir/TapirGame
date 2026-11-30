import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {RelicId} from './progression';

// Read the run snapshot: changing the next loadout must not change this run's HUD.
export class RelicHud extends Rectangle {
  private equipped?:readonly RelicId[];
  private slots:{frame:Rectangle;icon:Image}[]=[];
  constructor(parent:Container){
    super('relic-hud');
    this.widthInPixels=160;this.heightInPixels=48;this.leftInPixels=26;this.topInPixels=-12;
    this.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;
    this.thickness=0;this.isHitTestVisible=false;this.isVisible=false;parent.addControl(this);
    for(let i=0;i<3;i++){
      const frame=new Rectangle(`relic-hud-slot-${i}`);frame.widthInPixels=48;frame.heightInPixels=48;
      frame.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;frame.leftInPixels=i*56;frame.thickness=0;frame.isHitTestVisible=false;this.addControl(frame);
      const skin=new Image(`relic-hud-frame-${i}`,'/assets/kenney/ui-pack/slot.png');
      skin.stretch=Image.STRETCH_NINE_PATCH;skin.sliceLeft=skin.sliceTop=8;skin.sliceRight=skin.sliceBottom=56;skin.isHitTestVisible=false;frame.addControl(skin);
      const icon=new Image(`relic-hud-icon-${i}`);icon.widthInPixels=38;icon.heightInPixels=38;
      icon.stretch=Image.STRETCH_UNIFORM;icon.isHitTestVisible=false;frame.addControl(icon);
      this.slots.push({frame,icon});
    }
  }
  update(ids:readonly RelicId[]){
    if(this.equipped===ids)return;
    this.equipped=ids;this.isVisible=ids.length>0;
    this.slots.forEach((slot,i)=>{
      slot.frame.isVisible=i<ids.length;
      slot.icon.source=ids[i]?`/assets/pixel/relics/${ids[i]}.png`:'';
    });
  }
}
