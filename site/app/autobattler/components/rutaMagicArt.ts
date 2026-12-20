import type Phaser from 'phaser';

const names=['halo','spark','leaf','bolt','wake','grove'] as const;
export type MagicArt=typeof names[number];
const atlas='ruta-magic';
const tile=192;

/** Draw once at high resolution. Each cell has a transparent margin for rotated sampling. */
export function prepareRutaMagic(scene:Phaser.Scene){
 if(scene.textures.exists(atlas))return atlas;
 const canvas=document.createElement('canvas');
 canvas.width=tile*names.length;canvas.height=tile;
 const c=canvas.getContext('2d')!;
 names.forEach((name,index)=>{
  c.save();c.translate(tile*(index+.5),tile/2);
  const fill=(path:string,color:string|CanvasGradient)=>{
   c.fillStyle=color;c.fill(new Path2D(path));
  };
  const stroke=(path:string,color:string,width:number)=>{
   c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
  };
  const glow=(radius:number,colors:string[])=>{
   const light=c.createRadialGradient(0,0,0,0,0,radius);
   colors.forEach((color,i)=>light.addColorStop(i/(colors.length-1),color));
   c.fillStyle=light;c.fillRect(-radius,-radius,2*radius,2*radius);
  };
  const gradient=(colors:string[])=>{
   const paint=c.createLinearGradient(-88,0,88,0);
   colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color));
   return paint;
  };
  if(name==='halo'){
   glow(94,['#ffffd9','#e6ff8cc4','#79ff9570','#0fc49132','#15a88400']);
  }else if(name==='spark'){
   glow(88,['#fffbd9','#ffdb6750','#fff39f00']);
   fill('M-88 0 Q-7 -5 0 -90 Q6 -6 88 0 Q7 5 0 90 Q-6 6 -88 0','#fff9c2');
  }else if(name==='leaf'){
   fill('M-82 20 Q-30 -80 84 -23 Q32 76 -82 20',gradient(['#0a8169','#91ed7c','#ffe992']));
   fill('M-78 20 Q0 12 84 -23 Q32 76 -78 20','#248b69a8');
   stroke('M-88 24 Q-7 10 72 -18 M-15 8 L8 -24 M12 2 L38 10','#fff8ab',6);
  }else if(name==='bolt'){
   fill('M-89 -30 C-28 -11 12 -79 88 0 C28 68 -14 30 -89 42 Q-36 16 -48 1 Z','#146452');
   fill('M-87 -28 C-18 -8 10 -72 88 0 Q12 -30 -23 10 Z','#99f795');
   fill('M-87 40 Q-12 -9 85 0 Q32 49 -87 40',gradient(['#38cf9b','#bff790','#ffe577']));
   fill('M-73 4 C-14 5 9 -53 88 0 Q36 17 -10 19 Z','#fff492');
   fill('M-58 2 Q23 -35 84 0 Q19 18 -58 2','#ffffec');
   stroke('M-56 -20 Q-5 -58 61 -23 M-48 46 Q8 54 65 19','#f4ffc1',4);
  }else if(name==='wake'){
   fill('M-92 -22 Q-42 6 93 -45 L93 39 Q6 0 -92 40 Q-32 11 33 -3 Z',gradient(['#12976500','#1ba674a6','#85ffb4']));
   fill('M-94 9 Q-26 10 94 -22 L94 15 Q50 -6 -94 9',gradient(['#bbff8b00','#c4ff8d','#ffffc7']));
   fill('M-86 -49 Q-12 -2 92 -40 Q-20 9 -86 -49',gradient(['#50ee9a00','#68e5af','#fffca5']));
   fill('M-85 57 Q-6 4 94 31 Q-24 18 -85 57',gradient(['#92ed7900','#96eb84','#ffd875']));
  }else{
   glow(90,['#caff8540','#84ff9377','#50dc8600']);
   for(let i=0;i<10;i++){
    c.rotate(Math.PI/5);
    fill('M0 -21 Q-33 -59 0 -88 Q30 -58 0 -21','#77eaa363');
    stroke('M0 -21 Q-33 -59 0 -88 Q30 -58 0 -21 M0 -38 L0 -76','#dcffab',2.6);
   }
  }
  c.restore();
 });
 const texture=scene.textures.addCanvas(atlas,canvas)!;
 names.forEach((name,index)=>texture.add(name,0,index*tile,0,tile,tile));
 return atlas;
}
