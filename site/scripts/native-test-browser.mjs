import {spawn} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

/** A fresh native context avoids Playwright's always-visible focus override. */
export async function nativeTestBrowser(directory){
 const profile=new URL(`native-browser-${randomUUID()}/`,directory);mkdirSync(profile,{recursive:true});
 const process=spawn(chromium.executablePath(),['--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',`--user-data-dir=${fileURLToPath(profile)}`,'--no-first-run','--no-default-browser-check','--window-position=50,50','--window-size=1366,768','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;
 for(let attempt=0;attempt<100;attempt++){
  if(process.exitCode!==null)throw new Error('Isolated native browser exited before startup');
  try{port=Number(readFileSync(new URL('DevToolsActivePort',profile),'utf8').split('\n')[0]);if(port)break;}catch{/* Wait for Chrome to publish its own local debugging port. */}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 if(!port){process.kill();throw new Error('Native browser did not publish a debugging port');}
 const browser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`,{noDefaults:true});
 return {browser,context:browser.contexts()[0],close:async()=>{try{const session=await browser.newBrowserCDPSession();await session.send('Browser.close');}catch{/* Browser may already have closed its connection. */}await browser.close();if(process.exitCode===null)process.kill();}};
}
