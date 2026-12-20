import {writeFileSync} from 'node:fs';

/** Read-only artifact pages, separate from the owner's game. */
export function authoredReviewPages(directory,names,template,turnTemplate,clips,phases){
 const pages=new Map();
 for(const [hero,title] of [['selena','Селена'],['orion','Орион']]){
  const turn=turnTemplate.replaceAll('Рута',title).replaceAll('ruta',hero);
  const gallery=template.replaceAll('Искра',title).replaceAll('iskra',hero);
  const board=`<!doctype html><html lang="ru"><meta charset="utf-8"><title>${title} — фазы</title><style>body{background:#0b1c32;color:#eee;font:16px system-ui}.grid{display:grid;grid-template-columns:repeat(3,390px);gap:10px}.crop{position:relative;width:390px;height:310px;overflow:hidden}.crop img{position:absolute;width:1306px;left:-280px;top:0}a{color:#ace}</style><a href="${hero}-review-gallery.html">Видео</a> · <a href="${hero}-turn-board.html">Разворот</a>${[1,2,3,4].map(v=>`<h2>Атака ${v}</h2><div class="grid">${phases.map(([phase,label])=>`<article>${label}<div class="crop"><img src="${hero}-body-attack-${v}-1-${phase}.png"></div></article>`).join('')}</div>`).join('')}</html>`;
  for(const [name,html] of [[`${hero}-turn-board.html`,turn],[`${hero}-review-gallery.html`,gallery],[`${hero}-pose-board.html`,board]]){pages.set(name,html);writeFileSync(new URL(name,directory),html);}
  for(const facing of [1,-1])for(const time of [280,300,320,340,360,380,400,420,440,460,480,500,520,540,560,580,590,610,650])names.add(`${hero}-turn-${facing}-${time}.png`);
  for(const [id] of clips)for(const prefix of ['','rework-before/'])names.add(`${prefix}${hero}-clip-${id}.webm`);
  for(const name of [`${hero}-art-comparison.png`,`${hero}-with-sound.webm`])names.add(name);
  for(let v=1;v<=4;v++)for(const [phase] of phases)names.add(`${hero}-body-attack-${v}-1-${phase}.png`);
 }
 return pages;
}
