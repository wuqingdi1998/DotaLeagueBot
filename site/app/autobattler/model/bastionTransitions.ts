/** Milliseconds in replay time; contact correction remains a separate, short layer. */
export function bastionTransitionDuration(from:string,to:string){
 if(to==='stun')return 60;
 if(to.startsWith('attack:'))return 90;
 if(to.startsWith('basic:'))return 130;
 if(to.startsWith('ultimate:'))return 160;
 if(to==='walk')return 140;
 if(to==='idle'&&from==='walk')return 180;
 return 110;
}
