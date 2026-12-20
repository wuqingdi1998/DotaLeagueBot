/** Local rig angle: mirroring changes facing, not the vertical direction of a strike. */
export function attackAim(source:{x:number;y:number},target:{x:number;y:number}){
 return Math.max(-.65,Math.min(.65,Math.atan2(target.y-source.y,Math.max(1,Math.abs(target.x-source.x)))));
}
