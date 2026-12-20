import {heroes} from '@/lib/autobattler/catalog';
import {HeroPortrait} from './HeroCard';
export function HeroArtReview(){
 return <div className="ab-art-review" aria-label="Сравнение пяти образов">{heroes.map(hero=><article key={hero.id}>
  <h3>{hero.name}</h3><div className="ab-art-full"><HeroPortrait hero={hero} full/></div>
  <div className="ab-art-combat"><HeroPortrait hero={hero} combat/></div>
  <small>{hero.id==='orion'?'Копьё · круглый звёздный щит':hero.id==='bastion'?'Меч · закрытый шлем · щит':hero.id==='selena'?'Два серповидных клинка':hero.id==='ruta'?'Деревянный посох · косы':'Огненный клинок · рыжий хвост'}</small>
 </article>)}</div>;
}
