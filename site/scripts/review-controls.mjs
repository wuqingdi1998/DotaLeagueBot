/** Seek the exact recorded millisecond, rather than accepting a neighboring preparation frame. */
export async function seekBastionFrame(page,time){
 return seekReviewFrame(page,time,'Кадр Бастиона','.ab-bastion-canvas canvas');
}
export async function seekReviewFrame(page,time,sliderName,selector){
 const pause=page.getByRole('button',{name:'Пауза',exact:true});if(await pause.count())await pause.click();
 if(time===0){await page.getByRole('button',{name:'Сначала',exact:true}).click();await page.waitForFunction(selector=>Number(document.querySelector(selector)?.dataset.reviewTime)===0,selector);return;}
 const slider=page.getByRole('slider',{name:sliderName}),box=await slider.boundingBox(),max=Number(await slider.getAttribute('max'));
 await page.mouse.click(box.x+8+(box.width-16)*time/max,box.y+box.height/2);
 for(let attempt=0;attempt<64;attempt++){
  const value=Number(await slider.inputValue());if(value===time)break;
  await slider.press(value<time?'ArrowRight':'ArrowLeft');
 }
 if(Number(await slider.inputValue())!==time)throw new Error(`Cannot select exact review frame ${time}`);
 await page.waitForFunction(({time,selector})=>Number(document.querySelector(selector)?.dataset.reviewTime)===time,{time,selector});
}
