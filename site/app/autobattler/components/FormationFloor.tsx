import {boardCell,formationTile,projectBoardCell} from '@/lib/autobattler/formationGeometry';
export function FormationFloor({isPreparation,selected,onSelect,project}:{isPreparation:boolean;selected:number|null;onSelect:(index:number)=>void;project?:(row:number,column:number)=>{x:number;y:number}}){
 const tile=(index:number,side:number)=>{const {row,column}=boardCell(index,side);return project?[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([dr,dc])=>project(row+dr,column+dc)):formationTile(index,isPreparation,side);};
 const points=(vertices:{x:number;y:number}[])=>vertices.map(point=>`${point.x},${point.y}`).join(' ');
 return <svg className="ab-formation-floor" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label={isPreparation?'Поле 3 × 7':'Область 3 × 3'}>
  {[0,...(isPreparation?[1]:[])].flatMap(side=>Array.from({length:9},(_,index)=><polygon key={`${side}-${index}`} points={points(tile(index,side))} className={`ab-floor-cell ${side?'is-enemy':'is-ally'} ${side===0&&selected===index?'is-selected':''}`} data-cell-slot={side===0?index:undefined} onClick={side===0?()=>onSelect(index):undefined}/>))}
  {isPreparation&&[0,1,2].map(column=><polygon key={column} className="ab-floor-cell is-center" points={points([[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([dr,dc])=>(project??projectBoardCell)(3+dr,column+dc)))}/>)}
 </svg>;
}
