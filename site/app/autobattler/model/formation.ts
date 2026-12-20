import {migrateFormation,formationCellPercent} from '@/lib/autobattler/formationGeometry';
export type Formation=(string|null)[];
export const workshopSlots=Array.from({length:9},(_,i)=>{const point=formationCellPercent(i,false);return {...point,mobileX:point.x,mobileY:point.y};});
export const preparationSlots=workshopSlots.map((_,i)=>formationCellPercent(i,true));
export function assignPosition(team:Formation,position:number,hero:string):Formation{
 if(!Number.isInteger(position)||position<0||position>=9)throw new Error('Неизвестная позиция');
 const next=migrateFormation(team),previous=next.findIndex((id,index)=>id===hero&&index!==position);
 if(previous<0&&!next.includes(hero)&&next.filter(Boolean).length>=5&&next[position]===null)return next;
 if(previous>=0)next[previous]=next[position];next[position]=hero;return next;
}
