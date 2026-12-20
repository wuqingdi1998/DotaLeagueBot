import {beforeEach,expect,it,vi} from 'vitest';
import {newProfile} from '@/lib/autobattler/progression';
const mocks=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('./client',async original=>({...await original<object>(),gameRequest:mocks.request}));
import {GameRequestError} from './client';
import {requestLevel,restoreLevelOperation} from './levelOperation';
beforeEach(()=>{vi.clearAllMocks();const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)});});
it('recovers an uncertain upgrade with its original operation and owner',async()=>{
 const data={playerId:'one',profile:newProfile()};
 mocks.request.mockRejectedValueOnce(new GameRequestError('Ответ потерян',true)).mockResolvedValue(data);
 await expect(requestLevel('one','bastion')).rejects.toThrow();
 await restoreLevelOperation({playerId:'other',profile:newProfile()});expect(mocks.request).toHaveBeenCalledTimes(1);
 await restoreLevelOperation(data);
 expect(mocks.request.mock.calls[1][0]).toEqual(mocks.request.mock.calls[0][0]);
 await restoreLevelOperation(data);expect(mocks.request).toHaveBeenCalledTimes(2);
});
it('keeps other upgrades pending until a server decision and clears a confirmed rejection',async()=>{
 mocks.request.mockRejectedValueOnce(new GameRequestError('Нет ответа',true));
 await expect(requestLevel('one','bastion')).rejects.toThrow();
 await expect(requestLevel('one','iskra')).rejects.toThrow('Сначала обновите');expect(mocks.request).toHaveBeenCalledTimes(1);
 mocks.request.mockRejectedValueOnce(new GameRequestError('Недостаточно опыта',false));
 await expect(requestLevel('one','bastion')).rejects.toThrow('Недостаточно');
 await restoreLevelOperation({playerId:'one',profile:newProfile()});expect(mocks.request).toHaveBeenCalledTimes(2);
});
