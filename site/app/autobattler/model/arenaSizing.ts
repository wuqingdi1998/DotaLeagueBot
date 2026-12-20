export function arenaSize(width:number,height:number){return {width:Math.max(1,Math.round(width)),height:Math.max(1,Math.round(height))};}
export function combatFigureSize(width:number,height:number){return Math.max(48,Math.min(width<650?70:width/1366*143,height*.30));}
