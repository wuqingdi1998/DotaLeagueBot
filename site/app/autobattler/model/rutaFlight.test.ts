import {expect,it} from 'vitest';
import {rutaFlight} from './rutaFlight';

it('starts exactly on the staff and hits the target on both diagonals in either direction',()=>{
 const start={x:100,y:140};
 for(const x of [-330,230])for(const y of [70,225]){
  const end={x,y};
  expect(rutaFlight(start,end,145,0)).toMatchObject({...start,trail:0});
  expect(rutaFlight(start,end,145,1)).toMatchObject(end);
  const mid=rutaFlight(start,end,145,.5);
  expect(mid.y).toBeLessThan((start.y+y)/2);
  expect(Math.sign(Math.cos(mid.angle))).toEqual(Math.sign(x-start.x));
  expect(mid.trail).toBeLessThan(145*.57);
  expect(rutaFlight(start,end,145,.5,true).y).toBe((start.y+y)/2);
 }
});

it('keeps the arc and trail in proportion on resize and does not overshoot at short range',()=>{
 const a={x:20,y:90},b={x:32,y:120};
 for(const p of [0,.1,.5,.9,1]){
  const shot=rutaFlight(a,b,145,p);
  const scaled=rutaFlight({x:40,y:180},{x:64,y:240},290,p);
  expect(scaled.x).toBeCloseTo(2*shot.x);
  expect(scaled.y).toBeCloseTo(2*shot.y);
  expect(scaled.trail).toBeCloseTo(2*shot.trail);
  expect(shot.trail).toBeLessThanOrEqual(Math.hypot(12,30)*p);
 }
 expect(rutaFlight(a,a,145,.3)).toMatchObject({...a,trail:0,angle:0});
});
