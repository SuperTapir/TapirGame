// Currency icons are shared globally; the remaining artwork is wish-only.
export const UI_ASSETS={
  primogem:'/assets/wish/ui/primogem.webp',
  mora:'/assets/wish/ui/mora.webp',
  button:'/assets/wish/ui/button.webp',
  brand:'/assets/wish/ui/brand.png',
  banner:'/assets/wish/ui/banner-anemo.webp',
  splash:'/assets/wish/ui/splash-background.webp',
  result:'/assets/wish/ui/resultcard-bg.webp',
} as const;
export const UI_FONT='"Genshin UI", "Genshin UI Extra", "PingFang SC", "Microsoft YaHei", sans-serif';
export const uiIcon=(name:string)=>`/assets/wish/ui/${name}.svg`;
// Kenney Cursor Pack (Outline/Default); hotspots sit on the visible tip of each 32px glyph.
export const HOVER_CURSOR='url(/assets/kenney/cursor-pack/hand_point.png) 8 3, pointer';

export const VITAL_FONT='"KenPixel Square", "Tapir HUD Han", "PingFang SC", "Microsoft YaHei", sans-serif';
