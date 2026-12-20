import {checkAuthoredDesktop} from './check-authored-desktop.mjs';

export async function checkRutaDesktop(browser,url,directory){
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 try{
  await page.goto(url);await page.getByRole('button',{name:'Разработчик',exact:true}).click();await page.getByRole('button',{name:'Рута',exact:true}).click();await page.locator('.ab-authored-canvas canvas').waitFor();
  await checkAuthoredDesktop(page,directory,'ruta');console.log('Ruta: three desktop sizes, gray/silhouette and reduced-motion staff release checked');
 }finally{await page.close();}
}
