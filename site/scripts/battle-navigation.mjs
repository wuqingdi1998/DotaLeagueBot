/** Follow the same pause/exit route as a player; battle hides the general navigation. */
export async function openCampaign(page){
 if(await page.locator('.ab-battle-result').isVisible()){await page.getByRole('button',{name:'К кампании',exact:true}).click();return;}
 if(await page.locator('.ab-game.is-battle').count()&&!await page.getByRole('dialog',{name:'Пауза боя',exact:true}).count())await page.getByRole('button',{name:'Пауза',exact:true}).click();
 await page.getByRole('button',{name:'Кампания',exact:true}).last().click();
}
