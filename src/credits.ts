import {MenuPanel,label,stack} from './menu-panel';
import type {Scene} from '@babylonjs/core/scene';
export class Credits{
  private panel:MenuPanel;
  constructor(scene:Scene,click:()=>void){this.panel=new MenuPanel(scene,click);this.panel.onResize=()=>this.render();}
  get isOpen(){return this.panel.isOpen;}
  show(){
    this.panel.show('感谢社区创作者');this.render();
  }
  private render(){
    this.panel.reset('感谢社区创作者','素材与制作 / 感谢每一份创作');
    const rows=[
      ['角色、场景与界面','Kenney · CC0'],['祈愿界面与资源图标','Mantan21 Wish Simulator / HoYoverse'],['奥义图标','腾讯《火影忍者》手游 · 官方忍者资料站'],['奥义释放语音','腾讯《火影忍者》手游 · 官方忍者资料站'],['HUD 图标','Chequered Ink · 自定义免费许可'],['云与树木','Quaternius · CC0'],['石板铺装','Kay Lousberg / KayKit · CC0'],['云端神殿','Keith / Fertile Soil Productions · CC0'],['普通场景','动森音乐合集节选'],['地狱音乐','Super Mario Bros. · Castle Theme'],['界面 BGM','陶喆 · 用户确认授权'],['危与死亡音效','用户指定的《只狼》视频'],['鸟鸣 / 火焰','koertes / qubodup · CC BY 3.0'],['标题字体','ZCOOL KuaiLe · OFL 1.1'],['评级字体','Kaushan Script · Impallari / Marini · OFL 1.1'],
    ];
    for(const [title,author] of rows){const row=stack(this.panel.content,!this.panel.compact,this.panel.compact?undefined:26);row.addControl(label(title,15,26,'#7d806a'));row.children[0].width=this.panel.compact?1:.28;row.addControl(label(author,16,this.panel.compact?46:26));row.children[1].width=this.panel.compact?1:.68;}
    const links=[['奥义图标来源','/assets/ultimates/SOURCES.md'],['奥义语音来源','/assets/audio/ultimates/voices/SOURCES.md'],['祈愿与界面素材来源','/assets/wish/SOURCES.md'],['Kenney 素材来源','https://kenney.nl/assets'],['KayKit 素材与许可','https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0'],['Quaternius 素材与许可','https://poly.pizza/u/Quaternius'],['神庙作者与许可','/assets/fertile-soil/modular-temple/README.md'],['音乐与环境音署名','/assets/audio/Biome-Audio-LICENSES.md'],['环境音来源','https://opengameart.org/content/rain-loopable']];
    for(let i=0;i<links.length;i+=2){const row=stack(this.panel.content,true,48);for(const [title,url] of links.slice(i,i+2))this.panel.button(title,()=>window.open(url,'_blank','noopener'),false,row).width=.47;}
  }
}
