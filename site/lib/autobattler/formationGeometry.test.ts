import {expect,it} from 'vitest';
import {formationPoint,migrateFormation,formationCellPercent,projectFormation} from './formationGeometry';
import {newProfile,normalizeProfile,validateTeam} from './progression';
import {starter} from './catalog';
import {simulate} from './simulation';
import {simulateCampaign} from './campaign';
it('migrates old front/rear positions once without touching resources or progress',()=>{
 const profile=newProfile();profile.team=[...starter];profile.version=6;
 const before=structuredClone(profile);normalizeProfile(profile);
 expect(profile.team).toEqual([starter[0],null,starter[1],null,null,null,...starter.slice(2)]);
 const migrated=structuredClone(profile);normalizeProfile(profile);expect(profile).toEqual(migrated);
 expect(profile.collection).toEqual(before.collection);expect(profile.tickets).toBe(before.tickets);expect(profile.cleared).toEqual(before.cleared);
});
it('retains vacancies and rejects duplicate, foreign and oversized compositions',()=>{
 const profile=newProfile();const team=[null,...starter,null,null,null];
 expect(migrateFormation(team)).toEqual(team);expect(()=>validateTeam(profile,team)).not.toThrow();
 for(const invalid of [Array(9).fill('bastion'),[...team,'iskra'],team.map(id=>id==='ruta'?'veya':id)])expect(()=>validateTeam(profile,invalid)).toThrow();
});
it('uses three columns, seven rows and mirrored opposing halves',()=>{
 const player=Array.from({length:9},(_,i)=>formationPoint(i,0)),enemy=Array.from({length:9},(_,i)=>formationPoint(i,1));
 expect(new Set(player.map(p=>p.x)).size).toBe(3);expect(new Set(player.map(p=>p.y)).size).toBe(3);
 expect(Math.min(...player.map(p=>p.y))-Math.max(...enemy.map(p=>p.y))).toBe(120);
 for(let i=0;i<9;i++){expect(player[i].x+enemy[i].x).toBe(1000);expect(player[i].y+enemy[i].y).toBe(500);}
});
it('keeps cell identities in deterministic battles and all three campaign waves',()=>{
 const team=[null,starter[0],null,starter[1],null,starter[2],starter[3],null,starter[4]];
 const battle=simulate(team,starter,42,.2);expect(battle).toEqual(simulate(team,starter,42,.2));
 expect(battle.frames[0].units.filter(u=>u.side===0).map(u=>u.id)).toEqual(['0-1','0-3','0-5','0-6','0-8']);
 for(const unit of battle.frames[0].units)expect({x:unit.x,y:unit.y}).toEqual(formationPoint(Number(unit.id.split('-')[1]),unit.side));
 const campaign=simulateCampaign(team,starter,42,.2);expect(campaign.waves).toHaveLength(3);
 for(let i=1;i<3;i++){
 const previous=campaign.frames.find(f=>f.time===campaign.waves![i-1].end)!;
 const next=campaign.frames.find(f=>f.time===campaign.waves![i].start)!;
 for(const unit of previous.units.filter(u=>u.side===0))expect(next.units.find(u=>u.id===unit.id)?.hp).toBe(unit.hp);
 }
});

it('projects both teams horizontally with the same rising diagonal',()=>{
 const ally=[0,1,2].map(i=>formationCellPercent(i,true)),enemy=[0,1,2].map(i=>formationCellPercent(i,true,1));
 expect(ally.every(p=>p.x<50)).toBe(true);expect(enemy.every(p=>p.x>50)).toBe(true);
 expect(ally[2].x).toBeGreaterThan(ally[0].x);expect(ally[2].y).toBeLessThan(ally[0].y);
 // Enemy indices are viewed from their own side; projected columns keep the same diagonal.
 const sorted=enemy.toSorted((a,b)=>a.x-b.x);expect(sorted[2].y).toBeLessThan(sorted[0].y);
});

it('keeps archived projections explicit and uses the same tabletop in preparation and new combat',()=>{
 expect(projectFormation({x:315,y:142},6)).toEqual({x:31.5,y:27+142/500*63});
 expect(projectFormation({x:260,y:70},7)).toEqual({x:26,y:27+70/500*63});
 for(const side of [0,1])for(let index=0;index<9;index++)expect(projectFormation(formationPoint(index,side),8)).toEqual(formationCellPercent(index,true,side));
 expect(Math.hypot(formationPoint(1,0).x-formationPoint(0,0).x,formationPoint(1,0).y-formationPoint(0,0).y)).toBe(60);
 expect(Math.hypot(formationPoint(3,0).x-formationPoint(0,0).x,formationPoint(3,0).y-formationPoint(0,0).y)).toBe(60);
});
