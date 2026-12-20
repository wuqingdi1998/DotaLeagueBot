import type {ContactPoint} from './weaponContact';
export interface GaitGround extends ContactPoint{scale:number;facing:number;widthScale?:number}
export interface GaitFoot{point:ContactPoint;anchor:ContactPoint;start:ContactPoint;landing?:ContactPoint;isPlanted:boolean}
export interface GaitStop{foot:number;started:number;from:ContactPoint;target:ContactPoint}
export interface BastionGait{previous?:GaitGround;travel:number;phaseOffset:number;startTravel?:number;feet:GaitFoot[];direction:ContactPoint;lastTime:number;wasWalking:boolean;settling:number;startedAt:number;stop?:GaitStop;rise?:{time:number;y:number}}
