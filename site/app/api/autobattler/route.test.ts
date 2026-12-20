import {beforeEach,it,expect,vi} from 'vitest';
import {newProfile} from '@/lib/autobattler/progression';
const mocks=vi.hoisted(()=>({user:vi.fn(),mutate:vi.fn(),read:vi.fn(),history:vi.fn()}));
vi.mock('@/lib/autobattler/access',()=>({gameUser:mocks.user}));
vi.mock('@/lib/autobattler/storage',()=>({mutateProfile:mocks.mutate,readProfile:mocks.read,gameHistory:mocks.history}));
import {GET,POST} from './route';
let profile=newProfile();
beforeEach(()=>{vi.clearAllMocks();profile=newProfile();mocks.user.mockResolvedValue({discordId:'owner',isAdmin:false});mocks.read.mockResolvedValue(profile);mocks.history.mockResolvedValue([]);mocks.mutate.mockImplementation((_user,_id,_action,change)=>change(profile));});
const post=(input:Record<string,unknown>)=>POST(new Request('http://127.0.0.1:3100/api/autobattler',{method:'POST',headers:{Host:'127.0.0.1:3100',Origin:'http://127.0.0.1:3100'},body:JSON.stringify({operationId:'00000000-0000-4000-8000-000000000001',...input})}));
it('rejects writes from other origins before touching the profile',async()=>{
  const response=await POST(new Request('http://127.0.0.1:3100/api/autobattler',{method:'POST',headers:{Host:'127.0.0.1:3100',Origin:'https://example.com'},body:'{}'}));
  expect(response.status).toBe(403);expect(mocks.user).not.toHaveBeenCalled();expect(mocks.mutate).not.toHaveBeenCalled();
});
it('requires existing session and denies admin commands to regular users',async()=>{
  expect((await post({action:'admin',command:'all'})).status).toBe(403);expect(mocks.mutate).not.toHaveBeenCalled();
  mocks.user.mockRejectedValue(new Response(null,{status:401}));expect((await GET()).status).toBe(401);
});
it('rejects locked stages and ignores fabricated winner and reward values',async()=>{
  expect((await post({action:'battle',stage:15})).status).toBe(400);
  const response=await post({action:'battle',stage:1,winner:0,reward:1000000});const result=await response.json();
  expect(response.status).toBe(200);expect(result.reward).toBe(result.battle.winner===0?2:0);expect(result.profile.tickets).toBe(10+result.reward);expect(result.battle.frames.length).toBeGreaterThan(20);
});
it('binds every operation to the current account and keeps dev commands self-only',async()=>{
  mocks.user.mockResolvedValue({discordId:'owner',isAdmin:true});
  await post({action:'admin',command:'tickets',value:100,userId:'someone-else'});
  expect(mocks.mutate.mock.calls[0][0]).toBe('owner');expect(profile.tickets).toBe(110);
});
it('ignores fabricated level and experience and charges the authenticated profile',async()=>{
  const result=await (await post({action:'level',hero:'bastion',level:20,experience:999999,userId:'other'})).json();
  expect(result.profile.collection.bastion.level).toBe(2);expect(result.profile.experience).toBe(260);expect(mocks.mutate.mock.calls[0][0]).toBe('owner');
  expect((await post({action:'level',hero:'veya'})).status).toBe(400);
});

it('preserves uncertain outcomes and omits internal errors from client and logs',async()=>{
 const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 try{
  mocks.mutate.mockRejectedValueOnce(Object.assign(new Error('private database details'),{code:'08006'}));
  const response=await post({action:'level',hero:'bastion'}),body=await response.json();
  expect(response.status).toBe(503);expect(body.outcomeUnknown).toBe(true);expect(body.incident).toMatch(/^[a-f0-9]{8}$/);
  expect(JSON.stringify(body)).not.toContain('private database');expect(JSON.stringify(log.mock.calls)).not.toContain('private database');
 }finally{log.mockRestore();}
});

it('returns the current profile when restoring an older operation receipt',async()=>{
 const historical=newProfile();profile.tickets=8;profile.collection.bastion.level=2;
 mocks.mutate.mockResolvedValueOnce({profile:historical,summoned:['bastion']});
 const response=await post({action:'summon',count:1,shard:'blue'}),body=await response.json();
 expect(body.summoned).toEqual(['bastion']);expect(body.profile.tickets).toBe(8);
 expect(body.profile.collection.bastion.level).toBe(2);expect(mocks.read).toHaveBeenCalledWith('owner');
});
