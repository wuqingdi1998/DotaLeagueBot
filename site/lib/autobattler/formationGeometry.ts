import {GameRuleError} from './errors';
const slots = [
  {x:315,y:142},{x:275,y:329},
  {x:185,y:104},{x:145,y:245},{x:125,y:386},
] as const;

export function legacyFormationPoint(index:number,side:number){
  const point=slots[index];
  return {x:side===0?point.x:1000-point.x,y:point.y};
}

export function projectFormation(point:{x:number;y:number},version=6){
  if(version>=8)return projectBoardCell((point.y-70)/combatCellSize,(point.x-440)/combatCellSize);
  return {x:point.x/10,y:27+point.y/500*63};
}

export const combatCellSize=60;
export type Formation=(string|null)[];
export const board={columns:3,rows:7,sideCells:9,teamSize:5} as const;
/** Preserve front pair and back trio; already migrated saves retain vacancies. */
export function migrateFormation(team:Formation):Formation{
 if(team.length===9)return [...team];
 if(team.length!==5)throw new GameRuleError('Неизвестная расстановка');
 const next:Formation=Array(9).fill(null),cells=[0,2,6,7,8];
 team.forEach((id,index)=>{next[cells[index]]=id;});return next;
}
export function boardCell(index:number,side:number){
 if(!Number.isInteger(index)||index<0||index>=board.sideCells||![0,1].includes(side))throw new GameRuleError('Неизвестная клетка');
 return {column:side?2-index%board.columns:index%board.columns,row:side?2-Math.floor(index/board.columns):4+Math.floor(index/board.columns)};
}
export function formationPoint(index:number,side:number){
 const {column,row}=boardCell(index,side);
 return {x:440+column*combatCellSize,y:70+row*combatCellSize};
}
/** Oblique tabletop: rows run left-to-right, columns run bottom-left to top-right. */
export function projectBoardCell(row:number,column:number,isPreparation=true){
 const depth=6-row;
 return isPreparation?{x:12+depth*11+column*5.5,y:89-column*17-depth*1.4}:
  {x:18+depth*22+column*10,y:88-column*20-depth*2};
}
export function formationCellPercent(index:number,isPreparation:boolean,side=0){
 const {column,row}=boardCell(index,side);
 return projectBoardCell(row,column,isPreparation);
}
export function formationTile(index:number,isPreparation:boolean,side=0){
 const {row,column}=boardCell(index,side);
 return [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([dr,dc])=>projectBoardCell(row+dr,column+dc,isPreparation));
}

/** Version 7 used a vertical screen before the owner's perspective clarification. */
export function verticalFormationPoint(index:number,side:number){
 const {column,row}=boardCell(index,side);return {x:260+column*240,y:70+row*60};
}
