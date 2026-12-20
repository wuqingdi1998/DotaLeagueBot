import {readFileSync} from 'node:fs';

/** QA-only before material on the same recorded events; never changes game source. */
export function legacyArtPlugin(args){
 const hero=['iskra','ruta','orion','selena'].find(hero=>args.includes(`--legacy-${hero}`));
 if(!hero)return [];
 const title=hero[0].toUpperCase()+hero.slice(1),variable=['orion','selena'].includes(hero)?`authored${title}`:hero,factory=['orion','selena'].includes(hero)?`Authored${title}`:title;
 return [{name:`legacy-${hero}-renderer`,enforce:'pre',load(id){
  if(id.replaceAll('\\','/').endsWith('/components/combatActors.ts'))return readFileSync(id,'utf8').replace(new RegExp(`const ${variable}=unit\\.hero[^\\n]+;`),`const ${variable}:ReturnType<typeof create${factory}Rig>|undefined=undefined;`);
 }}];
}
