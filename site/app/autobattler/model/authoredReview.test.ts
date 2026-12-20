import {expect,it} from 'vitest';
import {authoredMotion} from './authoredMotion';
import {authoredReviewEvents} from './authoredReview';

it('shows the selected attack variant for both a melee weapon and a released staff',()=>{
 for(const hero of ['iskra','ruta','selena'])for(let variant=0;variant<4;variant++){
  const events=authoredReviewEvents(hero,`Атака ${variant+1}`,'source','target');
  expect(authoredMotion(events,hero,'source',hero==='ruta'?400:600)).toMatchObject({kind:'attack',age:0,variant});
 }
});
