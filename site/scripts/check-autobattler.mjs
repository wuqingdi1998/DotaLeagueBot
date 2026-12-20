import {checkFramePacing} from './check-frame-pacing.mjs';
import {checkFullPlayback} from './check-full-playback.mjs';
import {checkMotionLineup} from './check-motion-lineup.mjs';
import {checkSelenaEffects} from './check-selena-effects.mjs';
import {nativeTestBrowser} from './native-test-browser.mjs';
import {checkSelenaAuthoring} from './check-selena-authoring.mjs';
import {checkOrionEffects} from './check-orion-effects.mjs';
import {checkOrionAuthoring} from './check-orion-authoring.mjs';
import {legacyArtPlugin} from './legacy-art-plugin.mjs';
import {checkRutaDesktop} from './check-ruta-desktop.mjs';
import {checkRutaBattle} from './check-ruta-battle.mjs';
import {checkRutaProjectiles} from './check-ruta-projectiles.mjs';
import {checkRutaAuthoring} from './check-ruta-authoring.mjs';
import {checkBattleAssembly} from './check-battle-assembly.mjs';
import {checkEqualContact} from './check-equal-contact.mjs';
import {captureAuthoredReference} from './capture-authored-reference.mjs';
import {captureAuthoredMaterials} from './capture-authored-materials.mjs';
import {checkIskraAuthoring} from './check-iskra-authoring.mjs';
import {checkBastionInterruptions} from './check-bastion-interruptions.mjs';
import {checkBattleAuthoring} from './check-battle-authoring.mjs';
import {checkBastionAuthoring} from './check-bastion-authoring.mjs';
import {checkIskraGrip} from './check-iskra-grip.mjs';
import {checkReferenceFollowup} from './check-reference-followup.mjs';
import {checkMlaPriorities} from './check-mla-priorities.mjs';
import {checkBattleWindow} from './check-battle-window.mjs';
import {openCampaign} from './battle-navigation.mjs';
import {checkBastionArtAudio,checkHeroArtAudio} from './check-bastion-art-audio.mjs';
import {checkBastionMaterials} from './check-bastion-materials.mjs';
import {checkBastion} from './check-bastion.mjs';
import {checkPhaseControls} from './check-phase-controls.mjs';
import {checkNativeVisibility} from './check-native-visibility.mjs';
import {checkSceneEndurance} from './check-scene-endurance.mjs';
import {checkWeaponContact} from './check-weapon-contact.mjs';
import {checkSceneLifecycle} from './check-scene-lifecycle.mjs';
import {checkMotionReview} from './check-motion-review.mjs';
import {desktopViewports,standardDesktopViewports} from './desktop-viewports.mjs';
import {checkCombatResize} from './check-combat-resize.mjs';
import assert from "node:assert/strict";
import { mkdirSync, readFileSync,existsSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { chromium } from "playwright";
import {checkCombatPresentation} from "./check-combat-presentation.mjs";
import {checkTeamPresentation} from "./check-team-presentation.mjs";
import {checkHeroLibrary} from "./check-hero-library.mjs";
import {checkSummonPresentation} from "./check-summon-presentation.mjs";

const root = new URL("../", import.meta.url);
const directory = new URL(".data/autobattler/", root);
mkdirSync(directory, { recursive: true });
await build({
  configFile: false, root: fileURLToPath(root), logLevel: "error",
  plugins:[...(process.argv.includes('--gpu-renderer')?[{name:'gpu-renderer-probe',enforce:'pre',transform(code,id){if(id.split(String.fromCharCode(92)).join('/').endsWith('/components/BattleScene.tsx'))return code.replace(/type:battle\.units\.every\(unit=>unit\.hero in combatAtlases\)\?Phaser\.CANVAS:Phaser\.AUTO/,'type:Phaser.AUTO');}}]:[]),...legacyArtPlugin(process.argv),...(process.argv.includes('--baseline-action-search')?[{name:'recorded-before-index',enforce:'pre',load(id){if(id.replaceAll('\\','/').endsWith('/model/combatPresentation.ts'))return readFileSync(new URL('rework-before/combatPresentation-before-index.ts',directory),'utf8');}}]:[])],
  resolve: { alias: { "@": fileURLToPath(root) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: fileURLToPath(new URL("bundle/", directory)), emptyOutDir: true, minify:!process.argv.includes('--cpu'),
    lib: { entry: fileURLToPath(new URL("tests/autobattler-browser.tsx", root)), formats: ["iife"], name: "DevelopmentCheck", fileName: () => "preview.js" },
  },
});
const css = ['01-foundation.css','autobattler.css','autobattler-summon.css','autobattler-library.css','autobattler-combat.css','autobattler-team.css'].map(name=>readFileSync(new URL(`app/styles/${name}`,root),'utf8')).join('\n');
const server = createServer((request, response) => {
  if(request.url?.startsWith('/autobattler/')||request.url?.startsWith('/fonts/heroes/')){
    const asset=new URL(`public${request.url}`,root);
    if(!existsSync(asset)){response.writeHead(404);response.end();return;}
    response.setHeader('content-type',request.url.endsWith('.ttf')?'font/ttf':request.url.endsWith('.json')?'application/json':request.url.endsWith('.svg')?'image/svg+xml':request.url.endsWith('.webp')?'image/webp':'image/png');response.end(readFileSync(asset));
  } else if (request.url === "/preview.js") {
    response.setHeader("content-type", "text/javascript");
    response.end(readFileSync(new URL("bundle/preview.js", directory)));
  } else {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><div id="root"></div><button style="position:fixed;right:16px;bottom:16px;z-index:110;width:80px;height:44px">DEV i</button><script src="/preview.js"></script>`);
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const native=process.argv.includes('--native-performance')?await nativeTestBrowser(directory):undefined;
const browser = native?.browser??await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const onlyScenes=process.argv.includes('--scenes'),onlyTeam=process.argv.includes('--team'),onlyResize=process.argv.includes('--resize');
try {
 if(process.argv.includes('--frame-pacing')){await checkFramePacing(browser,`http://127.0.0.1:${server.address().port}`,directory);}
 else if(process.argv.includes('--full-playback')){await checkFullPlayback(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--lineup')){await checkMotionLineup(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--authored-final')){const url=`http://127.0.0.1:${server.address().port}`;await checkOrionAuthoring(browser,url,directory);await checkSelenaAuthoring(browser,url,directory);await checkIskraAuthoring(browser,url,directory);}else if(process.argv.includes('--selena-art-audio')){await checkHeroArtAudio(browser,`http://127.0.0.1:${server.address().port}`,directory,{hero:'selena',title:'Селена',canvasSelector:'.ab-authored-canvas canvas',sliderName:'Кадр героя',dataset:'authored',modes:[['Цепочка',6500],['Навык',2000],['Ультимейт',2000],['Ходьба',4500],['Попадание',2000]]});}else if(process.argv.includes('--selena-materials')){await captureAuthoredMaterials(browser,`http://127.0.0.1:${server.address().port}`,directory,'selena','Селена');}else if(process.argv.includes('--selena-effects')){await checkSelenaEffects(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--selena-authoring')||process.argv.includes('--selena-turn')){await checkSelenaAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--selena-reference')){await captureAuthoredReference(browser,`http://127.0.0.1:${server.address().port}`,directory,'selena','Селена');}else if(process.argv.includes('--orion-effects')){await checkOrionEffects(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--orion-materials')){await captureAuthoredMaterials(browser,`http://127.0.0.1:${server.address().port}`,directory,'orion','Орион');}else if(process.argv.includes('--orion-art-audio')){await checkHeroArtAudio(browser,`http://127.0.0.1:${server.address().port}`,directory,{hero:'orion',title:'Орион',canvasSelector:'.ab-authored-canvas canvas',sliderName:'Кадр героя',dataset:'authored',modes:[['Цепочка',6500],['Навык',2000],['Ультимейт',2000],['Ходьба',4500],['Попадание',2000]]});}else if(process.argv.includes('--orion-authoring')||process.argv.includes('--orion-turn')){await checkOrionAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--orion-reference')){await captureAuthoredReference(browser,`http://127.0.0.1:${server.address().port}`,directory,'orion','Орион');}else if(process.argv.includes('--ruta-desktop')){await checkRutaDesktop(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--ruta-materials')){await captureAuthoredMaterials(browser,`http://127.0.0.1:${server.address().port}`,directory,'ruta','Рута');}else if(process.argv.includes('--ruta-art-audio')){await checkHeroArtAudio(browser,`http://127.0.0.1:${server.address().port}`,directory,{hero:'ruta',title:'Рута',canvasSelector:'.ab-authored-canvas canvas',sliderName:'Кадр героя',dataset:'authored',modes:[['Цепочка',6500],['Навык',2000],['Ультимейт',2000],['Ходьба',4500],['Попадание',2000]]});}else if(process.argv.includes('--ruta-battle')){await checkRutaBattle(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--ruta-projectiles')){await checkRutaProjectiles(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--ruta-authoring')){await checkRutaAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--ruta-reference')){await captureAuthoredReference(browser,`http://127.0.0.1:${server.address().port}`,directory,'ruta','Рута');}else if(process.argv.includes('--battle-assembly')){await checkBattleAssembly(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if((process.argv.includes('--equal-contact')||process.argv.includes('--last-contact'))){await checkEqualContact(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--iskra-reference')){await captureAuthoredReference(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--iskra-art-audio')){await checkHeroArtAudio(browser,`http://127.0.0.1:${server.address().port}`,directory,{hero:'iskra',title:'Искра',canvasSelector:'.ab-authored-canvas canvas',sliderName:'Кадр героя',dataset:'authored',modes:[['Цепочка',6500],['Навык',2000],['Ультимейт',2000],['Ходьба',4500],['Попадание',2000]]});}else if(process.argv.includes('--iskra-materials')){await captureAuthoredMaterials(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--iskra-authoring')){await checkIskraAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--bastion-interruptions')){await checkBastionInterruptions(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--battle-authoring')){await checkBattleAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--bastion-authoring')){await checkBastionAuthoring(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--iskra-grip')){await checkIskraGrip(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--reference')||process.argv.includes('--reference-sample')){await checkReferenceFollowup(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--mla')){await checkMlaPriorities(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--window')){await checkBattleWindow(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--bastion-art-audio')){await checkBastionArtAudio(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if((process.argv.includes('--bastion-materials')||process.argv.includes('--bastion-matrix'))){await checkBastionMaterials(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--bastion')){await checkBastion(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--phases')){await checkPhaseControls(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--visibility')){await checkNativeVisibility(`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--endurance')){await checkSceneEndurance(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--contact')){await checkWeaponContact(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--lifecycle')){await checkSceneLifecycle(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(process.argv.includes('--motion')){await checkMotionReview(browser,`http://127.0.0.1:${server.address().port}`,directory);}else if(onlyResize){await checkCombatResize(browser,`http://127.0.0.1:${server.address().port}`,directory);}else{
 if(process.argv.length===2){const url=`http://127.0.0.1:${server.address().port}`;await checkMlaPriorities(browser,url,directory);await checkBattleWindow(browser,url,directory);await checkBastion(browser,url,directory);await checkPhaseControls(browser,url,directory);await checkMotionReview(browser,url,directory);await checkCombatResize(browser,url,directory);await checkSceneLifecycle(browser,url,directory);await checkWeaponContact(browser,url,directory);}
 if(onlyTeam||(!onlyScenes&&!process.argv.includes('--summon')&&!process.argv.includes('--library')&&!process.argv.includes('--combat')))await checkTeamPresentation(browser,`http://127.0.0.1:${server.address().port}`,directory);
 if(!onlyTeam&&!onlyScenes&&!process.argv.includes('--library')&&!process.argv.includes('--combat'))await checkSummonPresentation(browser,`http://127.0.0.1:${server.address().port}`,directory);
 if(!onlyTeam&&!onlyScenes&&!process.argv.includes('--summon')&&!process.argv.includes('--combat'))await checkHeroLibrary(browser,`http://127.0.0.1:${server.address().port}`,directory);
 if(!onlyTeam&&!onlyScenes&&!process.argv.includes('--summon')&&!process.argv.includes('--library'))await checkCombatPresentation(browser,`http://127.0.0.1:${server.address().port}`,directory);
 for(const [width,height] of (onlyTeam||['--summon','--library','--combat'].some(flag=>process.argv.includes(flag))?[]:onlyScenes?standardDesktopViewports:desktopViewports)){
  const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',error=>errors.push(error.message));page.on('response',response=>{if(response.url().includes('/autobattler/')&&response.status()>=400)errors.push(`Asset ${response.status()}: ${response.url()}`);});
  await page.goto(`http://127.0.0.1:${server.address().port}`);await page.getByRole('button',{name:'Герои',exact:true}).last().waitFor({timeout:10000}).catch(async error=>{console.log(errors,await page.locator('body').innerText());await page.screenshot({path:fileURLToPath(new URL('failure.png',directory))});throw error;});
  async function fits(name){
   await page.waitForTimeout(450);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),false,`${name} page overflow`);
   const overflowing=await page.locator('.ab-scene').evaluate(root=>[root,...root.querySelectorAll('*')].filter(element=>getComputedStyle(element).overflowY==='auto'||getComputedStyle(element).overflowY==='scroll').filter(element=>element.scrollHeight>element.clientHeight+1).map(element=>element.className));
   assert.deepEqual(overflowing.filter(value=>!value.includes('ab-scene-Команда')),[],`${name}: nested scroll`);
   const clipped=await page.locator('.ab-scene').evaluate(root=>{const bounds=root.getBoundingClientRect();return [...root.querySelectorAll('button,select,input,h2,p')].filter(element=>element.checkVisibility()&&!element.closest('.ab-library-book-scroll')).filter(element=>{const r=element.getBoundingClientRect();return (!root.classList.contains('ab-scene-Команда')&&(r.bottom>bounds.bottom+2||r.top<bounds.top-2))||r.left<bounds.left-2||r.right>bounds.right+2;}).map(element=>element.textContent?.slice(0,45));});
   assert.deepEqual(clipped,[],`${name}: content outside scene`);
   await page.screenshot({path:fileURLToPath(new URL(`${name}-${width}.png`,directory))});
  }
  await fits('campaign-start');
  for(const tab of ['Герои','Команда','Призыв','Кампания','Разработчик']){await page.getByRole('button',{name:tab,exact:true}).last().click();await fits(tab);}
  await page.getByRole('button',{name:'Герои',exact:true}).last().click();await page.getByRole('button',{name:'Эпические',exact:true}).click();assert.ok(await page.locator('.ab-card').count()>0);await page.getByRole('button',{name:'Эпические',exact:true}).click();
  const names=new Set();for(let i=0;i<12;i++){for(const name of await page.locator('.ab-card strong').allTextContents())names.add(name);const next=page.getByRole('button',{name:'Следующие герои',exact:true});if(await next.isDisabled())break;await next.click();}assert.equal(names.size,5);
  await page.locator('.ab-card').first().click();await fits('hero-profile');
  assert.equal(await page.locator('.ab-skill-buttons button').count(),3);
  for(const type of ['Базовый навык','Ультимейт',await page.getByRole('button',{name:'Лидерская пассивка',exact:true}).count()?'Лидерская пассивка':'Пассивка']){
   await page.getByRole('button',{name:type,exact:true}).click();await page.getByRole('dialog',{name:type,exact:true}).waitFor();
   const clipped=await page.locator('.ab-ability-dialog').evaluate(root=>[...root.querySelectorAll('button,h2,p,small')].filter(element=>{const r=element.getBoundingClientRect();return r.bottom>innerHeight||r.top<0||r.left<0||r.right>innerWidth;}).map(element=>element.textContent));assert.deepEqual(clipped,[]);
   await page.screenshot({path:fileURLToPath(new URL(`ability-${type}-${width}.png`,directory))});
   await page.getByRole('button',{name:'Закрыть умение'}).click();
  }
  await page.getByRole('button',{name:'Ультимейт',exact:true}).click();await page.getByRole('button',{name:'Показать способность'}).click();await page.getByRole('button',{name:'Закрыть героя'}).click();
  await page.getByRole('button',{name:'Редкие',exact:true}).click();
  await page.locator('.ab-card').first().click();await page.getByRole('button',{name:'Повысить уровень · 40 опыта',exact:true}).click();await page.getByRole('button',{name:'Повысить уровень · 80 опыта',exact:true}).waitFor();assert.equal(await page.locator('.ab-profile-level strong').innerText(),'2');await page.getByRole('button',{name:'Закрыть героя'}).click();
  await page.getByRole('button',{name:'Призыв',exact:true}).last().click();await page.getByRole('button',{name:'Призвать 1 · 1 оск.',exact:true}).click();await page.waitForTimeout(2000);assert.equal(await page.locator('.ab-summoned-hero').count(),0);await page.getByRole('button',{name:'Продолжить',exact:true}).waitFor();await fits('summon-reveal');await page.getByRole('button',{name:'Продолжить',exact:true}).click();
  await page.getByRole('button',{name:'Команда',exact:true}).last().click();assert.equal(await page.locator('.ab-field-unit').count(),9);assert.equal(await page.locator('.ab-enemy-unit').count(),0);
  const bastion=page.locator('.ab-roster [data-formation-hero="bastion"]');const inspect=await bastion.boundingBox();await page.mouse.move(inspect.x+inspect.width/2,inspect.y+inspect.height/2);await page.mouse.down();await page.getByRole('dialog',{name:'Бастион',exact:true}).waitFor();await page.mouse.up();await page.getByRole('dialog',{name:'Бастион',exact:true}).waitFor();await page.getByRole('button',{name:'Закрыть героя'}).click();
  async function dragTo(source,target){const a=await source.boundingBox(),b=await target.boundingBox();assert.ok(a&&b);await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,(await target.getAttribute('data-formation-hero'))!==null?b.y+b.height-2:b.y+b.height/2,{steps:12});await page.mouse.up();}
  const first=page.locator('[data-formation-slot="0"]'),second=page.locator('[data-formation-slot="1"]');
  await dragTo(first,second);assert.equal(await second.getAttribute('data-formation-hero'),'bastion');
  await dragTo(second,page.locator('.ab-roster-tools'));assert.equal(await second.getAttribute('data-formation-hero'),null);
  await dragTo(page.locator('.ab-roster [data-formation-hero="bastion"]'),second);assert.equal(await second.getAttribute('data-formation-hero'),'bastion');
  assert.equal(await page.locator('.ab-game').evaluate(element=>!element.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))),true);
await page.locator('.ab-floor-cell[data-cell-slot="4"]').click();await page.locator('.ab-card').first().click();await page.getByRole('button',{name:'Сохранить',exact:true}).click();await page.getByText('Состав сохранён',{exact:true}).waitFor();
  await openCampaign(page);await page.getByRole('button',{name:/^Подготовить отряд/}).click();assert.equal(await page.locator('.ab-field-unit').count(),18);await page.getByRole('button',{name:'Начать бой',exact:true}).click();await page.locator('canvas').waitFor();await page.getByRole('button',{name:'Скорость ×1',exact:true}).click();await page.getByRole('button',{name:'Пауза',exact:true}).click();await fits('arena');await page.getByRole('button',{name:'Продолжить',exact:true}).click();await page.getByRole('button',{name:'К кампании',exact:true}).waitFor({timeout:60000});await fits('result');
  await page.getByRole('button',{name:'Улучшить отряд',exact:true}).click();await page.locator('.ab-hero-library').waitFor();
  const savedProfile=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).profile);await page.reload();await page.locator('.ab-loading').waitFor({state:'hidden'});assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('heroes-summon-fixture')).profile),savedProfile);
  if(width===1920){
   const roster=await browser.newPage({viewport:{width,height}});
   await roster.goto(`http://127.0.0.1:${server.address().port}/?all=1`);
   await roster.getByRole('button',{name:'Команда',exact:true}).click();
   const cards=roster.locator('.ab-roster .ab-card');
   await cards.nth(4).waitFor();
   await roster.waitForTimeout(450);
   assert.equal(await cards.count(),5);
   assert.equal(await cards.evaluateAll(items=>new Set(items.map(item=>Math.round(item.getBoundingClientRect().top))).size),2);
   await roster.screenshot({path:fileURLToPath(new URL('roster-all-1920.png',directory))});
   await roster.close();
  }
  if(width===1366){
   await page.getByRole('button',{name:'Разработчик',exact:true}).click();
   await page.getByRole('button',{name:'Бои',exact:true}).click();
   await page.getByLabel('Противник 1').selectOption('orion');
   await page.getByRole('button',{name:'Тестовый бой',exact:true}).click();
   await page.locator('canvas').waitFor();
   await page.waitForTimeout(900);
   await page.getByRole('button',{name:'Пауза',exact:true}).click();
   await fits('orion-rig');
  }
  assert.deepEqual(errors,[]);console.log(`Fullscreen scenes, five heroes, summon concealment, fixed formation and combat verified ${width}×${height}`);await page.close();
 }
}}finally{if(native)await native.close();else await browser.close();server.close();}
