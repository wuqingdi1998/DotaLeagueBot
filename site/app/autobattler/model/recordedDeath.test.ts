import {expect,it} from 'vitest';
import {recordedDeathTime} from './recordedDeath';

it('uses the same lethal event at different render rates and ignores later unrelated effects',()=>{
 const events=[{time:1000,actor:'enemy',target:'hero',kind:'damage',amount:400,health:0},{time:1100,actor:'hero',target:'enemy',kind:'damage',amount:30,delivery:'dot' as const},{time:1150,actor:'enemy',target:'hero',kind:'stun',amount:0}];
 for(const frame of [1000,1008,1016,1033,1100,1200])expect(recordedDeathTime(events,'hero',frame)).toBe(1000);
});
