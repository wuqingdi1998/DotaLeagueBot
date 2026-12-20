import type {Battle} from '@/lib/autobattler/simulation';
export function BattleAdvice({battle,experience,isPreview,onPrepare,onUpgrade}:{battle:Battle;experience:number;isPreview:boolean;onPrepare:()=>void;onUpgrade:()=>void}){
 if(isPreview)return null;
 if(battle.winner!==0)return <div className="ab-battle-advice"><p>Попробуйте изменить расстановку: защитников ближе к центру, Руту за ними. Повышение уровней усилит отряд.</p><button onClick={onPrepare}>{battle.stage?'Изменить расстановку':'Выбрать этап'}</button></div>;
 if(experience>0)return <div className="ab-battle-advice"><p>Полученный опыт можно потратить на уровни героев. В профиле видны стоимость и прирост характеристик.</p><button onClick={onUpgrade}>Улучшить отряд</button></div>;
 return null;
}
