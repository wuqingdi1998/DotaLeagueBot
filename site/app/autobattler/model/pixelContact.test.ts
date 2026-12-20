import {expect,it} from 'vitest';
import {opaqueBodyAt,visibleBodyContact,type AlphaRegion} from './pixelContact';

const region:AlphaRegion={a:2,b:0,c:0,d:2,tx:100,ty:200,width:4,height:4,frameX:0,frameY:0,originX:.5,originY:.5,flipX:false,flipY:false,pixels:Uint8Array.from([0,0,0,0,0,255,255,0,0,0,255,0,0,0,0,0]),textureWidth:4,bounds:{left:96,right:104,top:196,bottom:204}};
it('rejects transparent pixels inside the same bounding rectangle',()=>{
 expect(opaqueBodyAt([region],{x:97,y:197})).toBe(false);expect(opaqueBodyAt([region],{x:99,y:199})).toBe(true);
 const shape={kind:'edge' as const,from:{x:96,y:196},to:{x:104,y:196}};
 expect(visibleBodyContact([region],shape,0)).toBeUndefined();expect(visibleBodyContact([region],shape,5)?.distance).toBeGreaterThan(0);
});
it('samples the same authored pixel after rotation and mirroring',()=>{
 const rotated={...region,a:0,b:2,c:-2,d:0};
 expect(opaqueBodyAt([rotated],{x:101,y:199})).toBe(true);
 expect(opaqueBodyAt([{...region,flipX:true}],{x:101,y:199})).toBe(true);
});

it('refines a fractional painted edge between the coarse search rows',()=>{
 const shifted={...region,ty:200.5,bounds:{...region.bounds,top:196.5,bottom:204.5}};
 const shape={kind:'edge' as const,from:{x:96,y:196},to:{x:104,y:196}};
 const contact=visibleBodyContact([shifted],shape,5)!;
 expect(contact.distance).toBeCloseTo(2.5);
 expect(opaqueBodyAt([shifted],contact)).toBe(true);
});

it('excludes opaque equipment outside the authored body core of a whole turn drawing',()=>{
 const clipped={...region,sourceRects:[{x:2,y:1,width:1,height:2}]};
 expect(opaqueBodyAt([clipped],{x:99,y:199})).toBe(false);
 expect(opaqueBodyAt([clipped],{x:101,y:199})).toBe(true);
});
