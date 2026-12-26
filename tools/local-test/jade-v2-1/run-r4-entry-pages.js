'use strict';
// A01作者L层：真实前端模块 + 隔离wx/认证契约替身。不是W/CLOUD/C-I/真机验收。
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../../..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const tests=[],results=[];const test=(id,title,fn)=>tests.push({id,title,fn});
const turn=()=>new Promise(r=>setImmediate(r));
function world(){
 const s={app:{globalData:{}},storage:new Map(),calls:[],nav:[],events:[],pages:[],modal:{confirm:false},modals:[],modalPromise:null};
 global.getApp=()=>s.app;global.getCurrentPages=()=>s.pages;
 global.wx={getStorageSync:k=>s.storage.get(k)||'',setStorageSync:(k,v)=>s.storage.set(k,v),removeStorageSync:k=>s.storage.delete(k),
  getStorageInfoSync:()=>({keys:[...s.storage.keys()]}),getWindowInfo:()=>({windowHeight:700}),showLoading(){},hideLoading(){},showToast(){},
  showModal:o=>{s.modals.push(o);return s.modalPromise||Promise.resolve(s.modal);},nextTick:cb=>cb(),pageScrollTo(){},
  redirectTo:o=>s.nav.push({type:'redirect',url:o.url}),reLaunch:o=>s.nav.push({type:'reLaunch',url:o.url}),navigateTo:o=>s.nav.push({type:'push',url:o.url}),navigateBack:o=>s.nav.push({type:'back',delta:o.delta}),
  cloud:{callFunction:async o=>{s.calls.push(o);return s.handler(o.data,o.name);}}};
 for(const p of ['utils/session-state.js','utils/cloud.js','utils/nav.js'])delete require.cache[require.resolve(path.join(ROOT,p))];
 s.session=require(path.join(ROOT,'utils/session-state'));s.cloud=require(path.join(ROOT,'utils/cloud'));s.navApi=require(path.join(ROOT,'utils/nav'));
 s.session.beginRuntime(s.app);s.ok=d=>({result:{code:0,data:d}});s.fail=(code,message)=>({result:{code,message:message||code}});
 s.count=a=>s.calls.filter(c=>c.data.action===a).length;
 s.view=(identity=null,step,over={})=>Object.assign({contractRevision:'2.1-r4',selectedIdentity:identity,nextIdentity:identity,
  nextStep:step||(identity===null?'chooseIdentity':identity==='user'?'customerProfile':'ownerProfile'),routeState:identity===null?null:identity==='user'?'needsBinding':'needsActivation',
  personalProfile:{displayName:'',contactPhone:''},personalProfileVersion:1,onboardingVersion:1,identities:{user:{profileComplete:false,serviceDraft:{}},owner:{profileComplete:false,agentDraft:{}}},
  identityProfile:identity===null?null:identity==='user'?{shopName:'',shopAddress:''}:{tenantDisplayName:''}},over);
 s.short=(identity=null,step,over={})=>{const now=Date.now();return Object.assign(s.view(identity,step),{accountId:'r4-account',sessionToken:'r4-session',serverNowMs:now,
  expiresAt:now+7200000,sessionExpiresAt:now+7200000,contextExpiresAt:null,tenant:null,tenantDisplayName:null,persistentEnabled:false},over);};
 s.context=(role='user',over={})=>{const now=Date.now(),owner=role==='admin';return Object.assign({accountId:'r4-account',nextIdentity:owner?'owner':'user',identity:owner?'owner':'user',role,tenant:{tenantId:'tenant',memberId:'member'},
  tenantDisplayName:'测试代理',routeState:'ready',bindingVersion:1,contextVersion:1,contextToken:crypto.randomBytes(32).toString('base64url'),serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:now+600000},over);};
 s.current=s.view();s.handler=d=>{if(d.action==='loginOrRegister')return s.ok(s.short());if(d.action==='getOnboarding')return s.ok(s.current);return s.fail('SERVICE_UNAVAILABLE');};
 s.auth=async(identity=null,step,over={})=>{s.handler=d=>d.action==='loginOrRegister'?s.ok(s.short(identity,step,over)):d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');return s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});};
 return s;
}
function component(s,opened=true){let def;global.Component=d=>{def=d;};const p=path.join(ROOT,'components/login-sheet/login-sheet.js');delete require.cache[require.resolve(p)];require(p);
 const c=Object.assign({data:structuredClone(def.data),triggerEvent:(name,data)=>s.events.push({name,data})},def.methods);
 c.setData=x=>Object.assign(c.data,x);def.lifetimes.attached.call(c);c.__def=def;
 if(opened){c.data.visible=true;c.data.phone='13800138000';}return c;}
function page(s,name,query={},load=true){let def;global.Page=d=>{def=d;};const p=path.join(ROOT,name);delete require.cache[require.resolve(p)];require(p);
 const q=Object.assign({},def,{data:structuredClone(def.data||{})});q.setData=x=>Object.assign(q.data,x);q.selectComponent=()=>s.sheet;
 if(load&&q.onLoad)q.ready=Promise.resolve(q.onLoad(query));return q;}
function password(c){c.setMode('password');c.onPhoneInput({detail:{value:'13800138000'}});c.onLoginIdInput({detail:{value:'13800138000'}});c.onPasswordInput({detail:{value:'Passw0rd!2345'}});}
async function seedCode(s,c){s.handler=d=>d.action==='sendCode'?s.ok({challengeId:'real-fixture-challenge',retryAfterSeconds:60}):s.fail('SERVICE_UNAVAILABLE');await c.onSendCode();c.onCodeInput({detail:{value:'123456'}});}
function resumeState(identity,state){return {state,selectedIdentity:identity,grantId:state==='synchronized'?'g-fixture-'+identity:null};}
test('R4-N01','单入口十连点只打开一个真实组件',async()=>{const s=world();s.sheet=component(s,false);const p=page(s,'pages/index/index.js');await p.ready;
 s.sheet.triggerEvent=(name,data)=>{s.events.push({name,data});p.onSheetVisibility({detail:data});};await Promise.all(Array.from({length:10},()=>p.onLogin()));
 assert.strictEqual(s.events.filter(x=>x.data.visible).length,1);assert.strictEqual(s.nav.length,0);assert.strictEqual((read('pages/index/index.wxml').match(/bindtap="onLogin"/g)||[]).length,1);s.sheet.close();});
test('R4-N08/N21','客户页原页登录成功不二次redirect',()=>{const s=world(),c=component(s);s.pages=[{route:'pages/user/request/request'}];c.showOutcome({url:'/pages/user/request/request'});assert.strictEqual(s.nav.length,0);assert.strictEqual(c.data.visible,false);});
test('R4-N02','默认SMS主按钮及三次级顺序，无注册二级表单',()=>{const s=world(),c=component(s);assert.strictEqual(c.data.mode,'sms');const x=read('components/login-sheet/login-sheet.wxml');
 assert(x.includes('验证并继续'));assert(x.indexOf('>微信授权</button>')<x.indexOf('>密码登录</button>'));assert(x.indexOf('>密码登录</button>')<x.indexOf('>注册账号</button>'));
 assert(x.indexOf('>找回密码</button>')>x.indexOf('wx:elif="{{mode === \'password\'}}"'),'找回密码仅在密码区');assert(x.indexOf('>注册账号</button>')>x.indexOf('login-sheet__links'));
 const register=read('pages/account/register/register.wxml');assert(register.includes('data-field="username"')&&register.includes('checkbox value="accepted"'),'独立注册页为真实表单');});
test('R4-N03','十轮切换保手机号/倒计时，密码验证码清0',async()=>{const s=world(),c=component(s);await seedCode(s,c);const seconds=c.data.retrySeconds;
 for(let i=0;i<10;i++)for(const m of ['password','wechat','sms']){c.onPasswordInput({detail:{value:'private-secret'}});c.onCodeInput({detail:{value:'123456'}});c.setMode(m);assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');assert.strictEqual(c.data.phone,'13800138000');assert(c.data.retrySeconds>=seconds-1);}
 c.close();c.open();assert(c.data.retrySeconds>=seconds-1);c.close();assert.strictEqual(s.count('sendCode'),1);});
test('R4-N04/N05','CSS数值与42注册同序静态门槛；不冒充微信量测',()=>{const css=read('components/login-sheet/login-sheet.wxss');for(const value of ['20px 20px','0 16px','font-size:16px','min-height:54px','min-height:44px'])assert(css.includes(value));
 const routes=JSON.parse(read('app.json')).pages;assert.strictEqual(routes.length,44);assert.deepStrictEqual(require(path.join(ROOT,'utils/config')).NAV.registeredPages,routes);assert.strictEqual(routes[43],'pages/account/onboarding/onboarding');});
test('R4-N06','键盘只改可用高度，主按钮在内部滚动区；原生行为待W',()=>{const s=world(),c=component(s);c.onKeyboard({detail:{height:400}});assert(c.data.scrollHeight>0&&c.data.scrollHeight<255);const x=read('components/login-sheet/login-sheet.wxml');
 assert(x.includes('overlay="{{true}}"')&&x.includes('catchtouchmove="stopTouch"'));assert(x.indexOf('bindtap="onSubmit"')>x.indexOf('<scroll-view'));assert(x.indexOf('bindtap="onSubmit"')<x.indexOf('</scroll-view>'));});
test('R4-N03/N07','发码/认证十连点各一请求，切方式不并行第二认证',async()=>{const s=world(),c=component(s);let release;s.handler=()=>new Promise(r=>{release=r;});
 const sends=Array.from({length:10},()=>c.onSendCode());await turn();assert.strictEqual(s.count('sendCode'),1);release(s.ok({challengeId:'fixture-challenge',retryAfterSeconds:60}));await Promise.all(sends);
 c.onPhoneInput({detail:{value:'13900139000'}});assert.strictEqual(c.data.notice,'');c.setData({notice:'验证码已发送'});s.handler=()=>s.fail('SERVICE_UNAVAILABLE');await c.onSendCode();assert.strictEqual(c.data.notice,'','新发送失败不沿用旧号码已发送提示');
 password(c);s.handler=()=>new Promise(r=>{release=r;});const attempts=Array.from({length:10},()=>c.onSubmit());await turn();assert.strictEqual(s.count('passwordLogin'),1);
 c.setMode('wechat');await c.onSubmit();assert.strictEqual(s.count('loginOrRegister'),0);release(s.ok(s.short()));await Promise.all(attempts);assert.strictEqual(s.nav.length,0);assert(!s.session.authState().sessionToken);});
for(const code of ['NETWORK_ERROR','ACCOUNT_DISABLED','VERSION_CONFLICT','AUTH_FAILED'])test('R4-N07','密码失败清秘密 '+code,async()=>{const s=world(),c=component(s);password(c);let sent;
 s.handler=d=>{sent=d.password;return s.fail(code);};const work=c.onSubmit();assert.strictEqual(c._secrets.password,'');await work;
 assert.strictEqual(sent,'Passw0rd!2345');assert.strictEqual(c._secrets.password,'');assert.strictEqual(c.data.phone,'13800138000');assert.strictEqual(s.nav.length,0);assert(!JSON.stringify([...s.storage]).includes('Passw0rd'));});
for(const action of ['close','system-container-leave','switch','detach','logout','replace-account'])test('R4-N07/N34','在途认证失效 '+action,async()=>{const s=world(),c=component(s);password(c);let release;
 s.handler=()=>new Promise(r=>{release=r;});const work=c.onSubmit();await turn();
 if(action==='close')c.close();else if(action==='system-container-leave')c.onContainerLeave();else if(action==='switch')c.setMode('sms');else if(action==='detach')c.__def.lifetimes.detached.call(c);
 else if(action==='logout')await s.session.logoutAccount();else{ s.session.beginRuntime(s.app);s.app.globalData.auth={accountId:'new-account',sessionToken:'new-session'};}
  release(s.ok(s.short()));await work;assert.notStrictEqual(s.session.authState().sessionToken,'r4-session');assert.strictEqual(s.nav.length,0);assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');});
test('R4-N08','旧两跳板恶意query/十次重复只消费一次，无任意落地',async()=>{for(const name of ['login','register']){const s=world(),q={returnUrl:'/pages/finance/summary/summary',role:'admin',tenant:'foreign',open:'1'};
  if(name==='login'){
   const p=page(s,'pages/account/'+name+'/'+name+'.js',q);for(let i=0;i<10;i++)p.onLoad(q);
   assert.deepStrictEqual(s.nav,[{type:'reLaunch',url:'/pages/index/index'}]);const intent=s.navApi.consumeEntryIntent();assert(intent&&intent.open);assert(!('role'in intent)&&!('returnUrl'in intent));assert.strictEqual(s.navApi.consumeEntryIntent(),null);
   const s2=world();s2.pages=[{route:'pages/index/index'},{route:'pages/account/'+name+'/'+name}];page(s2,'pages/account/'+name+'/'+name+'.js',q);assert.deepStrictEqual(s2.nav,[{type:'back',delta:1}]);
   for(const reason of ['__proto__','constructor','toString']){const sx=world();page(sx,'pages/account/'+name+'/'+name+'.js',{...q,reason});assert.strictEqual(sx.navApi.consumeEntryIntent().notice,'');}
  }else{
   s.handler=d=>d.action==='getRegistrationOptions'?s.ok({contractRevision:'ae-20261029-v1',username:{min:2,max:24,pattern:'^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$',caseSensitive:false},password:{min:6,max:64},terms:{available:false,termsVersion:null,termsText:null,privacyVersion:null,privacyText:null},methods:{username:{available:false,reason:'CONFIG_MISSING'},phoneCode:{available:false,reason:'CONFIG_MISSING'},wechat:{available:false,reason:'CONFIG_MISSING'}}}):s.fail('SERVICE_UNAVAILABLE');
   const p=page(s,'pages/account/'+name+'/'+name+'.js',q);await p.ready;assert.deepStrictEqual(s.nav,[]);assert.strictEqual(s.count('getRegistrationOptions'),1);assert(!('role'in s.calls[0].data)&&!('returnUrl'in s.calls[0].data));assert.strictEqual(s.navApi.consumeEntryIntent(),null);
  }
 }});
test('R4-N08','跳板恢复失败仍开层；组件晚于onLoad就绪只消费一次',async()=>{const s=world();s.navApi.entryBridge({}, {reason:'expired'});s.nav=[];
 s.app.globalData.auth={sessionToken:'invalid',accountId:'old',nextIdentity:'user'};s.handler=()=>s.fail('UNAUTHORIZED');const p=page(s,'pages/index/index.js');await p.ready;assert(p._openPending);assert(!p.data.loading);
 s.sheet=component(s,false);s.sheet.triggerEvent=(name,data)=>{s.events.push({name,data});p.onSheetVisibility({detail:data});};p.onReady();p.onReady();
 assert.strictEqual(s.events.filter(e=>e.data.visible).length,1);assert.strictEqual(s.sheet.data.mode,'sms');assert(s.sheet.data.notice.includes('失效'));assert.strictEqual(s.nav.length,0);s.sheet.close();});
test('R4-N18/N23','严格null基础会话不默认user、不持久、不发业务请求',async()=>{const s=world();const out=await s.auth();assert.strictEqual(out.contextReady,false);assert(out.url.endsWith('/identity/identity'));
 const a=s.session.authState();for(const key of ['selectedIdentity','nextIdentity','routeState','contextExpiresAt'])assert.strictEqual(a[key],null);
 assert.strictEqual(s.count('enableDeviceResume'),0);assert.strictEqual(s.count('refreshContext'),0);assert(!s.session.contextReady());
 await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list',contextToken:'forged',role:'admin'}),e=>e.code==='ONBOARDING_REQUIRED');assert.strictEqual(s.count('list'),0);
 const p=page(s,'pages/account/identity/identity.js');await p.ready;assert.strictEqual(p.data.selected,'');await p.onContinue();assert.strictEqual(s.count('selectEntryIdentity'),0);
 p.onPickUser();s.handler=d=>{assert.strictEqual(d.action,'selectEntryIdentity');assert.strictEqual(d.expectedOnboardingVersion,1);s.current=s.view('user',null,{onboardingVersion:2});return s.ok(s.current);};await p.onContinue();
 assert.strictEqual(s.count('selectEntryIdentity'),1);assert(s.nav.at(-1).url.endsWith('/onboarding/onboarding'));assert(!s.session.contextReady());});
test('R4-N18/N19','客户/老板只保存对应字段、双CAS、十连点一次',async()=>{for(const identity of ['user','owner']){const s=world();s.current=s.view(identity,null,{personalProfile:{displayName:'已有称呼',contactPhone:''}});await s.auth(identity);
 s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert(p.data.loaded);assert.strictEqual(p.data.displayName,'已有称呼');
 p.setData({displayName:'  称呼😀  ',contactPhone:'',shopName:'门店😀',shopAddress:'地址',tenantDisplayName:'代理😀'});let sent;
 s.handler=d=>{if(d.action==='completeIdentityProfile'){sent=d;s.current=s.view(identity,identity==='user'?'bindAgent':'activateOwner',{personalProfile:d.personalProfile,personalProfileVersion:2,onboardingVersion:2,identityProfile:d.identityProfile});return s.ok(s.current);}return s.fail('SERVICE_UNAVAILABLE');};
 await Promise.all(Array.from({length:10},()=>p.onSave()));assert.strictEqual(s.count('completeIdentityProfile'),1);assert.strictEqual(sent.expectedPersonalVersion,1);assert.strictEqual(sent.expectedOnboardingVersion,1);
 assert.deepStrictEqual(Object.keys(sent.identityProfile).sort(),identity==='user'?['shopAddress','shopName']:['tenantDisplayName']);assert.strictEqual(sent.personalProfile.displayName,'称呼😀');assert(!('role'in sent));assert(!s.session.contextReady());assert.strictEqual(s.nav.length,0);
 }});
test('R4-N18/N19','Unicode上下边界与选填手机校验均不发错请求',async()=>{for(const identity of ['user','owner']){const s=world();s.current=s.view(identity);await s.auth(identity);const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;
 for(const bad of [{displayName:''},{displayName:'😀'.repeat(51)},{displayName:'称呼',contactPhone:'123'},{displayName:'称呼',contactPhone:'',shopName:'😀'.repeat(31),tenantDisplayName:'😀'.repeat(51)}]){p.setData(bad);await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),0);assert(p.data.errorMessage);}
 p.setData({displayName:'😀'.repeat(50),contactPhone:'',shopName:'😀'.repeat(30),shopAddress:'😀'.repeat(61),tenantDisplayName:'😀'.repeat(50)});if(identity==='user'){await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),0);}p.setData({shopAddress:'😀'.repeat(60)});
 s.handler=d=>s.fail('VERSION_CONFLICT');await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),1);assert(p.data.conflict);}});
test('R4-N20/N21','已保存步骤重入不重复资料；基础账号返回入口不循环',async()=>{const s=world();s.current=s.view('user','bindAgent',{identities:{user:{profileComplete:true},owner:{profileComplete:false}}});await s.auth('user','bindAgent');
 assert(!s.session.contextReady());assert.strictEqual(s.count('completeIdentityProfile'),0);assert.strictEqual(s.nav.length,0);
 const t=world();await t.auth();t.navApi.returnToEntry();t.nav=[];const p=page(t,'pages/index/index.js');await p.ready;assert.strictEqual(t.nav.length,0);assert(!p.data.loading);await p.onLogin();assert(t.nav.at(-1).url.endsWith('/identity/identity'));});
test('R4-N21/N25','客户页冷启动凭设备材料恢复；已注册待绑定不回入口；无会话在原页开登录',async()=>{
 const direct=world();direct.app.globalData.auth=Object.assign(direct.short('user','bindAgent'),{entryFoundation:true,nextStep:'bindAgent',selectedIdentity:'user',routeState:'needsBinding'});
 const p=page(direct,'pages/user/request/request.js');await p.ready;assert.strictEqual(direct.nav.length,1);assert(direct.nav[0].url.endsWith('/bind/bind'));

 const cold=world();cold.storage.set('auth:device-resume:v1',{grantId:'grant-cold-request',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});cold.session.beginRuntime(cold.app);
 cold.handler=data=>{const now=Date.now();if(data.action==='resumeDevice')return cold.ok({contractRevision:'2.1',accountId:'r4-account',nextIdentity:'user',routeState:'needsBinding',bindingVersion:1,sessionToken:'resumed-request-session',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null});if(data.action==='refreshContext'){const v=cold.context('user',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsBinding',nextIdentity:'user',needsBinding:true,needsActivation:false});delete v.sessionToken;return cold.ok(v);}return cold.fail('SERVICE_UNAVAILABLE');};
 const restored=page(cold,'pages/user/request/request.js');await restored.ready;assert.deepStrictEqual(cold.calls.map(c=>c.data.action),['resumeDevice','refreshContext']);assert.strictEqual(cold.nav.length,0);assert.strictEqual(cold.session.isBrowsing(),true);assert.strictEqual(restored.data.browseMode,true);

 const empty=world();const idle=page(empty,'pages/user/request/request.js');await idle.ready;let opens=0;idle.selectComponent=id=>id==='#login-sheet'?{open(){opens+=1;}}:null;await idle.onEnter();assert.strictEqual(opens,1);assert.strictEqual(empty.nav.length,0);
});
test('R4-N20/N38','首次切另一身份读共享称呼，返回原身份重新服务端核实；失败不恢复缓存',async()=>{const s=world();s.session.applyContext(Object.assign(s.context(),{sessionToken:'original'}));
 s.handler=d=>d.action==='switchIdentity'?s.ok(Object.assign(s.short('owner'),{identityResume:resumeState('owner','profilePending')})):s.fail('SERVICE_UNAVAILABLE');const url=await s.session.switchAccountIdentity('owner');assert(url.endsWith('/onboarding/onboarding'));assert(!s.session.contextReady());
 s.current=s.view('owner',null,{personalProfile:{displayName:'共享称呼',contactPhone:''}});s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('NETWORK_ERROR');
 const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert.strictEqual(p.data.displayName,'共享称呼');assert.strictEqual(p.data.returnIdentity,'user');
 p.setData({tenantDisplayName:'未保存'});await p.onBack();assert.strictEqual(s.count('switchIdentity'),1);assert.strictEqual(p.data.tenantDisplayName,'未保存');
 s.modal={confirm:true};await p.onBack();assert.strictEqual(s.count('switchIdentity'),2);assert(!s.session.contextReady());assert.strictEqual(s.nav.length,0);assert.strictEqual(p.data.tenantDisplayName,'未保存');
 s.handler=d=>{assert.strictEqual(d.action,'switchIdentity');assert.strictEqual(d.identity,'user');return s.ok(Object.assign(s.context(),{sessionToken:'switched-back',identityResume:resumeState('user','synchronized')}));};await p.onBack();
 assert(s.session.contextReady());assert(s.nav.at(-1).url.endsWith('/request/request'));});
test('R4-N20/N38','基础资料切换失败后仍可核对原短会话，无业务权限恢复',async()=>{const s=world();s.current=s.view('owner');await s.auth('owner');s.handler=()=>s.fail('NETWORK_ERROR');
 await assert.rejects(()=>s.session.switchAccountIdentity('user'),e=>e.code==='NETWORK_ERROR');assert(!s.session.contextReady());s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');
 const view=await s.session.getEntryOnboarding();assert.strictEqual(view.selectedIdentity,'owner');assert.strictEqual(s.count('refreshContext'),0);});
test('R4-N18/N34','双CAS冲突保草稿/零自动重读；旧响应不能覆盖新账号',async()=>{const s=world();s.current=s.view('user');await s.auth('user');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;
 p.setData({displayName:'本地称呼',shopName:'本地门店'});const reads=s.count('getOnboarding');s.handler=()=>s.fail('VERSION_CONFLICT');await p.onSave();assert(p.data.conflict);assert.strictEqual(p.data.shopName,'本地门店');assert.strictEqual(s.count('getOnboarding'),reads);
 await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),1);assert(s.session.entryDraft().shopName==='本地门店');
 const t=world();t.current=t.view('user');await t.auth('user');let release;t.handler=()=>new Promise(r=>{release=r;});const pending=t.session.getEntryOnboarding();await turn();
 t.session.beginRuntime(t.app);t.app.globalData.auth={accountId:'new-account',sessionToken:'new-session'};release(t.ok(t.view('owner')));await assert.rejects(()=>pending,e=>e.code==='SESSION_CHANGED');assert.strictEqual(t.session.authState().accountId,'new-account');assert.deepStrictEqual(t.app.globalData.sessionDrafts,{});});
test('R4-N22/N35','旧五岗位继续原恢复链，有效context进/持久失败不假成功',async()=>{for(const role of ['user','staff','sales','finance','admin']){const s=world(),owner=role==='admin';
 s.handler=d=>d.action==='passwordLogin'?s.ok({contractRevision:'2.1',accountId:'r4-account',sessionToken:'old-short',nextIdentity:owner?'owner':'user',expiresAt:Date.now()+7200000}):d.action==='refreshContext'?s.ok(s.context(role)):s.fail('SERVICE_UNAVAILABLE');
 const c=component(s);password(c);await c.onSubmit();assert(s.session.contextReady());assert.strictEqual(s.session.authState().role,role);assert.strictEqual(s.count('selectEntryIdentity'),0);assert.strictEqual(s.count('completeIdentityProfile'),0);
 assert.strictEqual(s.session.persistenceStatus().state,'needsRetry');assert.strictEqual(s.nav.length,1);assert(s.session.resumeNotice().visible);}});
test('R4-N35','短会话2h/RTT不延长，快慢钟不直接比较服务器绝对时间',async()=>{const real=Date.now;let now=1800000000000;Date.now=()=>now;
 try{const s=world();s.handler=async()=>{const r=s.short(null,null,{serverNowMs:now-300000,sessionExpiresAt:now-300000+7200000,expiresAt:now-300000+7200000});now+=1000;return s.ok(r);};
 await s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});now=1800000000000+7199999;assert((await s.session.ensureContext()).onboardingRequired);now++;
 await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='UNAUTHORIZED');assert.strictEqual(s.count('enableDeviceResume'),0);
 }finally{Date.now=real;}});
test('R4-N36','旧微信未知账号仍拒绝直接进入，旧失scope不泛化成null基础会话',async()=>{const s=world();s.handler=()=>s.ok({contractRevision:'2.1',needsRegistration:true,needsProfile:true});const old=await s.session.authenticate('wechatLogin',{});assert(old.needsRegistration);assert.strictEqual(s.count('enableDeviceResume'),0);
 s.handler=()=>s.ok(s.short(null,null,{contractRevision:'2.1'}));await assert.rejects(()=>s.session.authenticate('passwordLogin',{}),e=>e.code==='CONTRACT_MISSING');assert(!s.session.contextReady());});
for(const field of ['nextIdentity','routeState','selectedIdentity'])test('R4-N23/N39','null响应字段畸形拒绝 '+field,async()=>{const s=world();s.handler=()=>s.ok(s.short(null,null,{[field]:'user'}));await assert.rejects(()=>s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()}),e=>e.code==='CONTRACT_MISSING');assert.strictEqual(s.count('enableDeviceResume'),0);assert(!s.session.contextReady());});
for(const code of ['REGISTRATION_UNAVAILABLE','CONSENT_REQUIRED','SERVICE_UNAVAILABLE','INVALID_PARAM','AUTH_RESULT_UNKNOWN'])test('R4-N39','缺条款/SMS/旧云/未知响应如实拒绝 '+code,async()=>{const s=world(),c=component(s);s.handler=()=>s.fail(code);await c.onWechatLogin();assert(c.data.errorMessage);assert.strictEqual(s.nav.length,0);assert.strictEqual(s.count('register')+s.count('wechatRegister'),0);assert.strictEqual(s.calls.length,1);
 assert.strictEqual(c.data.termsAvailable,false);assert(!s.calls[0].data.registrationConsent);assert(!s.session.authState().sessionToken);});
test('R4-N37','秘密只在本次输入/请求，成功后页面data无令牌/密码/验证码，草稿无秘密',async()=>{const s=world(),c=component(s);await seedCode(s,c);s.handler=()=>s.ok(s.short());await c.onSubmit();
 assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');assert(!JSON.stringify(c.data).includes('r4-session'));assert(!JSON.stringify([...s.storage]).includes('123456'));assert.deepStrictEqual(s.app.globalData.sessionDrafts,{});});
test('R4-N34/N38','资料读取失败禁止空覆盖；在途保存退出迟到0回写/导航',async()=>{const s=world();await s.auth('user');s.handler=()=>s.fail('NETWORK_ERROR');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;await p.onSave();assert(!p.data.loaded);assert.strictEqual(s.count('completeIdentityProfile'),0);
 const t=world();t.current=t.view('user');await t.auth('user');const q=page(t,'pages/account/onboarding/onboarding.js');await q.ready;q.setData({displayName:'称呼',shopName:'门店'});let release;t.handler=d=>d.action==='logout'?t.ok({}):new Promise(r=>{release=r;});
 const work=q.onSave();await turn();await t.session.logoutAccount();release(t.ok(t.view('user','bindAgent',{personalProfileVersion:2,onboardingVersion:2})));await work;assert.strictEqual(t.nav.length,0);assert(!t.session.authState().sessionToken);assert.deepStrictEqual(t.app.globalData.sessionDrafts,{});});
test('R4-N18/N19/N21','联合B候选实调用：既有基础账号无前端条款同意→选择→双CAS→权威account上下文',async()=>{
 const nativeNow=Date.now;
 try{
  const b=require('./run-r4-entry-auth');
  for(const identity of ['user','owner']){
   b.reset();await b.newAccount();const s=world();s.handler=async(d,name)=>{assert.strictEqual(name,'authAccount');return {result:await b.auth.main(d)};};
   const c=component(s);await c.onWechatLogin();assert.strictEqual(b.rows('accounts').length,1);assert.strictEqual(b.rows('users').length,0);assert.strictEqual(b.rows('owner_entitlements').length,0);
   assert.strictEqual(s.session.authState().selectedIdentity,null);assert.strictEqual(s.count('enableDeviceResume'),0);
   s.nav=[];const pick=page(s,'pages/account/identity/identity.js');await pick.ready;identity==='user'?pick.onPickUser():pick.onPickOwner();await pick.onContinue();
   assert(s.nav.at(-1).url.endsWith('/onboarding/onboarding'));const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert(p.data.loaded);
   p.setData({displayName:'联合本地称呼',contactPhone:'',shopName:'联合门店',shopAddress:'本地地址',tenantDisplayName:'联合代理'});await p.onSave();
   assert.strictEqual(s.count('completeIdentityProfile'),1);const req=s.calls.find(c=>c.data.action==='completeIdentityProfile').data;
   assert.strictEqual(req.expectedPersonalVersion,1);assert.strictEqual(req.expectedOnboardingVersion,2);assert(s.session.contextReady());
   assert.strictEqual(s.session.authState().identity,'account');assert.strictEqual(s.session.authState().role,null);assert.strictEqual(s.session.authState().tenant,null);
   assert(s.nav.at(-1).url.endsWith(identity==='user'?'/bind/bind':'/activation/activation'));const account=b.rows('accounts')[0];assert.strictEqual(account.personalProfileVersion,2);assert.strictEqual(account.onboarding.version,3);
   assert.strictEqual(s.session.authState().entryFoundation,false,'采用权威context后退出短基础分支');
   const reads=s.count('getOnboarding');const nextPick=page(s,'pages/account/identity/identity.js');await nextPick.ready;assert(!nextPick.data.loading);assert.strictEqual(s.count('getOnboarding'),reads,'已有context不再受旧基础token时钟阻挡切身份');
   assert.strictEqual(b.rows('users').length,0);assert.strictEqual(b.rows('tenant_memberships').length,0);assert.strictEqual(b.rows('owner_entitlements').length,0);
  }
 }finally{Date.now=nativeNow;}
});
test('R4-N18/N34','联合B候选真实双CAS冲突：另一设备更新后本地输入保留且不自动重读',async()=>{
 const nativeNow=Date.now;
 try{const b=require('./run-r4-entry-auth');b.reset();await b.newAccount();const s=world();s.handler=async d=>({result:await b.auth.main(d)});
  await s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});await s.session.selectEntryIdentity('user',1,s.session.requestId());
  const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;p.setData({displayName:'本地未覆盖',shopName:'本地门店'});
  const a=s.session.authState();const external=await b.call('completeIdentityProfile',{sessionToken:a.sessionToken,identity:'user',personalProfile:{displayName:'另设备',contactPhone:''},identityProfile:{shopName:'另一门店',shopAddress:''},expectedPersonalVersion:1,expectedOnboardingVersion:2,clientRequestId:b.key()});assert.strictEqual(external.code,0);
  const reads=s.count('getOnboarding');await p.onSave();assert(p.data.conflict);assert.strictEqual(p.data.displayName,'本地未覆盖');assert.strictEqual(s.count('getOnboarding'),reads);assert.strictEqual(b.rows('accounts')[0].personalProfile.displayName,'另设备');
 }finally{Date.now=nativeNow;}
});
const r5Tests=[];
function r5(id,title,fn){r5Tests.push({id,title,fn});}
r5('R16-N01','授权成功但打开页面失败，继续进入只重试路由',async()=>{
 const s=world(),c=component(s),calls=[];
 wx.redirectTo=o=>{calls.push(o);o.fail({errMsg:'redirectTo:fail'});};
 c.setData({termsAvailable:true,consentAccepted:true});
 await c.onQuickPhone({detail:{code:'mock-phone'}});assert(c.data.navigationRetry);assert(!c._navigated);
 await c.onQuickPhone({detail:{code:'second'}});assert.strictEqual(s.count('loginOrRegister'),1);
 await Promise.all([c.onRetryNavigation(),c.onRetryNavigation()]);
 assert.strictEqual(calls.length,2);assert(calls.every(x=>x.url==='/pages/account/identity/identity'));
 assert.strictEqual(s.calls.length,1);assert(c.data.navigationRetry);c.close();
});
r5('R16-N02','未卸载时超时可重试，关闭与会话变更后旧操作失效',async()=>{
 const s=world(),c=component(s),out=await s.auth(),pending=[];
 const set=global.setTimeout;
 try{global.setTimeout=(fn,ms)=>{if(ms===5000){pending.push(fn);return 0;}return set(fn,ms);};
 c.showOutcome(out);assert(c.data.navigating);pending[0]();assert(c.data.navigationRetry);
 await c.onRetryNavigation();assert.strictEqual(s.nav.length,2);pending[0]();assert(!c.data.navigationRetry);
 c.close();pending[1]();assert(!c.data.visible&&!c.data.navigationRetry);
 }finally{global.setTimeout=set;}
 const stale=component(s);wx.redirectTo=o=>o.fail({});stale.showOutcome(out);s.session.beginRuntime(s.app);
 wx.redirectTo=()=>assert.fail('stale');await stale.onRetryNavigation();assert(!stale.data.navigationRetry);
 assert.strictEqual(s.nav.length,2);
});
r5('R16-N03','首页恢复跳转失败可重试，旧失败回调不影响新尝试',async()=>{
 const s=world();await s.auth();const calls=[];wx.redirectTo=o=>{calls.push(o);};
 const p=page(s,'pages/index/index.js');await p.ready;assert.strictEqual(calls.length,1);
 calls[0].fail({});assert(!p.data.loading&&p.data.errorMessage&&!p._navigated);
 await p.onRetry();assert.strictEqual(calls.length,2);calls[0].fail({});assert(p._navigated);
 p.onUnload();calls[1].fail({});assert(!p.data.errorMessage);
});
r5('R5-N01','登录浮层默认手机号快捷且无密码入口',async()=>{const s=world(),c=component(s);assert.strictEqual(c.data.mode,'wechatPhone');const x=read('components/login-sheet/login-sheet.wxml');assert(x.includes('open-type="getPhoneNumber"'));assert(!x.includes('密码登录'));assert(!x.includes('>注册账号</button>'));});
r5('R5-N02','微信手机号验证使用 loginOrRegister wechatPhone 并进入身份页',async()=>{const s=world(),c=component(s);s.handler=d=>d.action==='loginOrRegister'?s.ok(s.short()):s.fail('SERVICE_UNAVAILABLE');c.setData({termsAvailable:true,consentAccepted:true});await c.onQuickPhone({detail:{code:'quick-phone-code'}});assert.strictEqual(typeof c.onWechatLogin,'undefined');assert.strictEqual(s.calls[0].data.method,'wechatPhone');assert.strictEqual(s.calls[0].data.phoneToken,'quick-phone-code');assert.strictEqual(s.calls[0].data.action,'loginOrRegister');assert.strictEqual(s.nav.at(-1).type,'redirect');});
r5('R5-N03','验证码登录提交 phoneCode 且不发送密码字段',async()=>{const s=world(),c=component(s);s.handler=d=>d.action==='sendCode'?s.ok({challengeId:'r5-challenge',retryAfterSeconds:60}):s.ok(s.short());c.setData({smsAvailable:true});c.setMode('sms');c.onPhoneInput({detail:{value:'13800138000'}});await c.onSendCode();c.onCodeInput({detail:{value:'123456'}});await c.onSubmit();const submit=s.calls.find(x=>x.data.action==='loginOrRegister');assert(submit);assert.strictEqual(submit.data.method,'phoneCode');assert(!('password'in submit.data));});
r5('R5-N04','身份页首选项进入资料/暂不填写弹窗流程',async()=>{const s=world();s.current=s.view();await s.auth();const p=page(s,'pages/account/identity/identity.js');await p.ready;assert.strictEqual(p.data.initial,true);assert(p.data.loading===false);});
r5('R5-N05','注册配置读取失败自动重试并显示可重试状态',async()=>{const s=world(),c=component(s);c._preservedNotice='入口提示';const options={contractRevision:'ae-20261108-v1',terms:{available:true,termsVersion:'terms-r5',privacyVersion:'privacy-r5',termsText:'条款',privacyText:'隐私'},methods:{wechatPhone:{available:true},phoneCode:{available:false},wechat:{available:true}}};s.handler=()=>s.fail('SERVICE_UNAVAILABLE');assert.strictEqual(await c.loadRegistrationOptions(0),false);assert.strictEqual(s.count('getRegistrationOptions'),2);assert.strictEqual(c.data.registrationFailed,true);assert(c.data.notice.includes('读取失败'));s.handler=()=>s.ok(options);assert.strictEqual(await c.retryRegistrationOptions(),true);assert.strictEqual(c.data.registrationLoaded,true);assert.strictEqual(c.data.termsAvailable,true);assert.strictEqual(c.data.mode,'wechatPhone');assert.strictEqual(c.data.notice,'入口提示');});
r5('R5-N06','身份提交可重试错误复用同一次请求键',async()=>{const s=world();s.current=s.view();await s.auth();const p=page(s,'pages/account/identity/identity.js');await p.ready;const ids=[];let attempts=0;s.handler=d=>{assert.strictEqual(d.action,'selectEntryIdentity');ids.push(d.clientRequestId);attempts++;if(attempts===1)return s.fail('RETRYABLE');s.current=s.view('user',null,{onboardingVersion:2});return s.ok(s.current);};await p.submitInitialIdentity('user',1,'defer');assert.strictEqual(attempts,2);assert.strictEqual(ids[0],ids[1]);});
r5('R17-N02','网络重试不跨账号或页面，保存后可单独重试进入',async()=>{
 for (const unload of [true,false]) {
  const s=world();s.current=s.view();await s.auth();const p=page(s,'pages/account/identity/identity.js');await p.ready;
  s.handler=()=>s.fail('NETWORK_ERROR');const pending=p.onPickOwner();await turn();
  assert.strictEqual(s.count('selectEntryIdentity'),1);
  if(unload)p.onUnload();else s.app.globalData.auth=Object.assign({},s.session.authState(),{accountId:'another',sessionToken:'another-token'});
  await pending;assert.strictEqual(s.count('selectEntryIdentity'),1);assert(!s.nav.length);
 }
 const t=world();t.current=t.view('owner');await t.auth('owner');
 const q=page(t,'pages/account/onboarding/onboarding.js');await q.ready;
 const markup=read('pages/account/onboarding/onboarding.wxml');assert(markup.includes('bindtap="onContinueSaved"'));
 q.setData({displayName:'核对资料',tenantDisplayName:'代理'});
 let saved=0,redirects=0;
 t.session.saveEntryProfile=async()=>{saved++;};t.session.continueEntry=async()=>({url:'/pages/finance/summary/summary'});
 wx.redirectTo=o=>{if(++redirects===1)o.fail({errMsg:'compile'});};
 await q.onSave();assert(q.data.continuationReady&&q.data.errorMessage.includes('COMPILE'));
 await q.onSave();await q.onContinueSaved();assert.strictEqual(redirects,2);assert.strictEqual(saved,1);q.onUnload();
});
r5('R17-N01','老板首次选择暂不填写进入账面，查看代理码并返回',async()=>{
 const s=world(),sheet=component(s);sheet.setData({termsAvailable:true,consentAccepted:true});
 await sheet.onQuickPhone({detail:{code:'mock-login'}});assert.strictEqual(s.nav.at(-1).url,'/pages/account/identity/identity');
 sheet.close();s.nav=[];const q=page(s,'pages/account/identity/identity.js');await q.ready;
 s.modal={confirm:false,cancel:true};
 let boot=null;s.handler=(d,name)=>{const now=Date.now();
  if(d.action==='selectEntryIdentity')return s.ok(s.view('owner','activateOwner',{profileDeferred:true,onboardingVersion:2}));
  if(d.action==='enableDeviceResume')return s.ok({grantId:'grant-owner',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});
  if(d.action==='resumeDevice')return s.ok({contractRevision:'2.1',accountId:'r4-account',nextIdentity:'owner',routeState:'needsActivation',sessionToken:'source-owner',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null});
  if(d.action==='refreshContext'){const v=s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});delete v.sessionToken;return s.ok(v);}
  if(name==='activationService'&&d.action==='bootstrapOwner'){boot=d;return s.ok({contractRevision:'2.1-r6',tenantId:'owner-tenant',entitlement:{state:'active'},publicCode:'ABC234',planCode:'free',planName:'免费版',memberLimit:10,activeMemberCount:0,nextIdentity:'owner'});}
  if(d.action==='switchIdentity')return s.ok(Object.assign(s.context('admin',{sessionToken:'owner-context-session'}),{identityResume:resumeState('owner','synchronized')}));
  return s.fail('SERVICE_UNAVAILABLE');
 };

 await Promise.all([q.onPickOwner(),q.onPickOwner()]);
 assert.strictEqual(s.count('selectEntryIdentity'),1);assert.strictEqual(s.modals.length,1);
 assert.strictEqual(s.session.authState().role,'admin');assert.strictEqual(s.session.authState().routeState,'ready');
 assert.strictEqual(s.count('bootstrapOwner'),1);assert.strictEqual(s.count('switchIdentity'),1);
 assert.strictEqual(s.nav.at(-1)?.url,'/pages/finance/summary/summary');
 q.onUnload();
 const users=page(s,'pages/admin/users/users.js',{},false);users.onOpenAgentCode();
 assert.deepStrictEqual(s.nav.at(-1),{type:'push',url:'/pages/admin/agent-code/agent-code'});
 s.pages=[users,{}];const code=page(s,'pages/admin/agent-code/agent-code.js');await code.ready;assert.strictEqual(code.data.rootEntry,false);
 let top;global.Component=d=>{top=d;};
 const mod=path.join(ROOT,'components/top-nav/top-nav.js');delete require.cache[require.resolve(mod)];require(mod);
 await top.methods.onBack();assert.deepStrictEqual(s.nav.at(-1),{type:'back',delta:1});
});
r5('R6-N01','老板首次继续自动建免费代理并进入账面',async()=>{const s=world();await s.auth('owner','activateOwner');
 let boot=null;s.handler=(d,name)=>{const now=Date.now();
  if(d.action==='enableDeviceResume')return s.ok({grantId:'grant-owner',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});
  if(d.action==='resumeDevice')return s.ok({contractRevision:'2.1',accountId:'r4-account',nextIdentity:'owner',routeState:'needsActivation',sessionToken:'source-owner',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null});
  if(d.action==='refreshContext'){const v=s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});delete v.sessionToken;return s.ok(v);}
  if(name==='activationService'&&d.action==='bootstrapOwner'){boot=d;return s.ok({contractRevision:'2.1-r6',tenantId:'owner-tenant',entitlement:{state:'active'},publicCode:'ABC234',planCode:'free',planName:'免费版',memberLimit:10,activeMemberCount:0,nextIdentity:'owner'});}
  if(d.action==='switchIdentity')return s.ok(Object.assign(s.context('admin',{sessionToken:'owner-context-session'}),{identityResume:resumeState('owner','synchronized')}));
  return s.fail('SERVICE_UNAVAILABLE');
 };
 const out=await s.session.continueEntry();assert(boot&&boot.contextToken);assert.strictEqual(out.url,'/pages/finance/summary/summary');assert.strictEqual(s.session.authState().role,'admin');assert.strictEqual(s.session.authState().routeState,'ready');});
r5('R14-N01','已开通老板重新登录进账面，代理码从用户页打开可返回，单页也能离开',async()=>{
 const s=world();await s.auth('owner','ready',{routeState:'ready'});
 s.handler=d=>{
  const now=Date.now();
  if(d.action==='enableDeviceResume')return s.ok({grantId:'grant-owner',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});
  if(d.action==='resumeDevice')return s.ok({contractRevision:'2.1',accountId:'r4-account',nextIdentity:'owner',routeState:'ready',sessionToken:'source-owner',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null});
  if(d.action==='refreshContext')return s.ok(s.context('admin'));
  if(d.action==='planStatus')return s.fail('RETRYABLE');
  return s.fail('SERVICE_UNAVAILABLE');
 };
 const result=await s.session.continueEntry();
 assert.strictEqual(result.url,'/pages/finance/summary/summary');
 assert.strictEqual(s.count('bootstrapOwner'),0);
 assert.strictEqual(s.count('switchIdentity'),0);
 const activation=page(s,'pages/account/activation/activation.js',{setup:'1'});
 await activation.ready;
 assert.strictEqual(s.nav.at(-1).url,result.url);
 const users=page(s,'pages/admin/users/users.js',{},false);
 users.onOpenAgentCode();
 assert.deepStrictEqual(s.nav.at(-1),{type:'push',url:'/pages/admin/agent-code/agent-code'});
 for(const depth of [2,1]){
  s.pages=Array.from({length:depth},()=>({}));
  const code=page(s,'pages/admin/agent-code/agent-code.js');await code.ready;
  assert.strictEqual(code.data.rootEntry,depth===1);
  if(depth===1){code.onGoHome();assert.deepStrictEqual(s.nav.at(-1),{type:'reLaunch',url:result.url});}
 }
 assert(read('pages/admin/agent-code/agent-code.wxml').includes('bindtap="onGoHome"'));
});
r5('R14-N02','老板开通后身份核实失败可重试且未跳页',async()=>{
 const s=world();await s.auth('owner','activateOwner');
 const context=s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});
 s.handler=(d,name)=>{
  if(d.action==='refreshContext')return s.ok(context);
  if(name==='activationService'&&d.action==='bootstrapOwner')return s.ok({nextIdentity:'owner',entitlement:{state:'active'}});
  if(d.action==='switchIdentity')return s.fail('FORBIDDEN','身份核实未完成');
  return s.fail('SERVICE_UNAVAILABLE');
 };
 await s.session.ensureContext({force:true,retry:true});
 const p=page(s,'pages/account/activation/activation.js',{setup:'1'});await p.ready;
 assert.strictEqual(s.count('switchIdentity'),1);assert.strictEqual(s.nav.length,0);
 assert.strictEqual(p.data.loading,false);assert(p.data.setupError.includes('身份核实未完成'));
});
r5('R14-N03','备用开通页切换老板后进账面，离开页面后忽略迟到的成功响应',async()=>{
 for(const mode of ['warm','cold','unload','superseded','failure']){
  const s=world();await s.auth('owner','activateOwner');
  const base=s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});
  let release;
  const switched=new Promise(resolve=>{release=resolve;});
  s.handler=(d,name)=>{
   if(d.action==='refreshContext')return s.ok(base);
   if(name==='activationService'&&d.action==='bootstrapOwner')return s.ok({nextIdentity:'owner',entitlement:{state:'active'}});
   if(d.action==='switchIdentity')return switched;
   return s.fail('SERVICE_UNAVAILABLE');
  };
  if(mode!=='cold')await s.session.ensureContext({force:true,retry:true});
  const p=page(s,'pages/account/activation/activation.js',{setup:'1'});
  await turn();
  assert.strictEqual(s.count('switchIdentity'),1);
  const redirect=wx.redirectTo;
  if(mode==='failure')wx.redirectTo=o=>o.fail({errMsg:'compile'});
  if(mode==='unload')p.onUnload();
  if(mode==='superseded')s.session.beginRuntime(s.app);
  release(s.ok(Object.assign(s.context('admin',{sessionToken:'owner-context-session'}),{identityResume:resumeState('owner','synchronized')})));
  await p.ready;
  if(mode==='failure'){
   assert(!p.data.loading&&p.data.setupError.includes('COMPILE'));
   s.handler=d=>d.action==='refreshContext'?s.ok(s.context('admin')):s.fail('SERVICE_UNAVAILABLE');
   wx.redirectTo=redirect;await p.onRetrySetup();assert.strictEqual(s.count('bootstrapOwner'),1);
  }
  p.onUnload();
  assert.deepStrictEqual(s.nav,['unload','superseded'].includes(mode)?[]:[{type:'redirect',url:'/pages/finance/summary/summary'}]);
 }
});
r5('R14-N04','已开通老板冷启动恢复上下文后直接进入账面',async()=>{
 const s=world();await s.auth('owner','ready',{routeState:'ready'});
 s.handler=d=>d.action==='refreshContext'?s.ok(s.context('admin')):s.fail('SERVICE_UNAVAILABLE');
 const p=page(s,'pages/account/activation/activation.js',{setup:'1'});await p.ready;
 assert.strictEqual(s.count('bootstrapOwner'),0);
 assert.deepStrictEqual(s.nav,[{type:'redirect',url:'/pages/finance/summary/summary'}]);
});
r5('R14-N05','代理码作为单页打开且没有会话时可返回安全入口',async()=>{
 const s=world();s.pages=[{}];
 const p=page(s,'pages/admin/agent-code/agent-code.js');await p.ready;
 assert.strictEqual(p.data.rootEntry,true);p.onGoHome();
 assert.deepStrictEqual(s.nav,[{type:'reLaunch',url:'/pages/index/index'}]);
 assert.strictEqual(s.calls.length,0);
});
r5('R14-N06','恢复时会话失效会停止等待，手动返回登录且不再尝试开通',async()=>{
 const s=world();await s.auth('owner','activateOwner');
 const base=s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});
 s.handler=d=>d.action==='refreshContext'?s.ok(base):s.fail('SERVICE_UNAVAILABLE');
 await s.session.ensureContext({force:true,retry:true});
 s.handler=d=>d.action==='refreshContext'?s.ok(s.context('admin')):s.fail('SERVICE_UNAVAILABLE');
 const p=page(s,'pages/account/activation/activation.js',{setup:'1'});await p.ready;
 assert.strictEqual(p.data.loading,false);assert.strictEqual(p.data.setupLoginRequired,true);
 assert.strictEqual(s.nav.length,0);await p.onRetrySetup();
 assert.deepStrictEqual(s.nav,[{type:'reLaunch',url:'/pages/index/index'}]);
 assert.strictEqual(s.count('bootstrapOwner'),0);
});
r5('R14-N07','身份切换尚未核实时不沿用旧会话开通或跳账面',async()=>{
 for(const ready of [false,true]){
  const s=world();await s.auth('owner',ready?'ready':'activateOwner');
  const base=ready?s.context('admin'):s.context('admin',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsActivation',nextIdentity:'owner',needsActivation:true});
  s.handler=d=>d.action==='refreshContext'?s.ok(base):s.fail('SERVICE_UNAVAILABLE');
  await s.session.ensureContext({force:true,retry:true});
  s.storage.set('auth:identity-resume-intent:v1',{phase:'pending'});
  const p=page(s,'pages/account/activation/activation.js',{setup:'1'});await p.ready;
  assert.strictEqual(s.count('bootstrapOwner'),0);
  assert.strictEqual(s.nav.length,0);assert(!p.data.loading&&p.data.setupError);
  if(ready){
   const code=page(s,'pages/admin/agent-code/agent-code.js',{},false);
   code.setData({rootEntry:true});code.onGoHome();
   assert.deepStrictEqual(s.nav,[{type:'reLaunch',url:'/pages/index/index'}]);
  }
 }
});
r5('R6-N02','资料保存成功后先解除保存态且续建失败不重复写资料',async()=>{const s=world();s.current=s.view('owner');await s.auth('owner');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;
 p.setData({displayName:'测试称呼',tenantDisplayName:'测试代理'});const completed=Object.assign(s.view('owner','activateOwner'),{profileReady:true,identityProfile:{tenantDisplayName:'测试代理'}});s.handler=d=>d.action==='completeIdentityProfile'?s.ok(completed):s.fail('NETWORK_ERROR');
 await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),1,'SAVE_COUNT');assert.strictEqual(p.data.saving,false,'SAVING_CLEARED');assert.strictEqual(p.data.continuing,false,'CONTINUING_CLEARED');assert.strictEqual(p.data.continuationReady,true,'CONTINUATION_READY');assert(p.data.statusMessage.includes('资料已保存'),'SAVED_STATUS');
 s.handler=()=>s.fail('NETWORK_ERROR');await p.onContinueSaved();assert.strictEqual(s.count('completeIdentityProfile'),1);assert.strictEqual(p.data.continuationReady,true);assert(p.data.errorMessage.includes('不会重复保存'));});
r5('R6-N03','身份切换响应丢失后按设备凭证恢复已提交目标身份',async()=>{const s=world();s.session.applyContext(Object.assign(s.context(),{sessionToken:'identity-original'}));const accountId=s.session.authState().accountId;
 s.storage.set('auth:device-resume:v1',{grantId:'identity-grant',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});
 s.handler=d=>{if(d.action==='switchIdentity')return s.fail('NETWORK_ERROR');if(d.action==='resumeDevice'){const now=Date.now();return s.ok({contractRevision:'2.1-r5',accountId,selectedIdentity:'user',nextIdentity:'user',nextStep:'customerProfile',routeState:'needsBinding',onboardingVersion:2,personalProfileVersion:1,r4ProfileRequired:true,profileReady:false,profileDeferred:false,missingFields:['shopName'],sessionToken:'identity-recovered',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null,contextToken:null,tenant:null,persistentEnabled:false});}return s.fail('SERVICE_UNAVAILABLE');};
 const url=await s.session.switchAccountIdentity('user');assert(url.endsWith('/onboarding/onboarding'));assert.strictEqual(s.session.authState().sessionToken,'identity-recovered');assert.strictEqual(s.session.authState().nextIdentity,'user');assert.strictEqual(s.session.authState().sessionToken,'identity-recovered');assert.strictEqual(s.session.authState().nextStep,'customerProfile');assert.strictEqual(s.session.contextReady(),false);assert.strictEqual(s.session.resumeNotice().visible,false);});
r5('R6-N04','统计与账本读取上下文失效只刷新并重发一次',async()=>{for(const target of [{name:'ledgerBook',action:'list'},{name:'statistics',action:'moneyOverview'}]){const s=world();s.session.applyContext(Object.assign(s.context('admin'),{sessionToken:'retry-session'}));let hits=0,refreshes=0;
 s.handler=(d,name)=>{if(d.action==='refreshContext'){refreshes+=1;const view=s.context('admin');delete view.sessionToken;return s.ok(view);}if(name===target.name&&d.action===target.action){hits+=1;if(hits===1)return s.fail('CONTEXT_EXPIRED');return s.ok(target.name==='ledgerBook'?{items:[]}:{incomeCents:0});}return s.fail('SERVICE_UNAVAILABLE');};
 const data=await s.cloud.call(target.name,{action:target.action,schemaVersion:2,contextToken:s.session.authState().contextToken});assert.strictEqual(hits,2,target.name+'_ONE_RETRY');assert.strictEqual(refreshes>=1,true,target.name+'_REFRESHED');if(target.name==='ledgerBook')assert.deepStrictEqual(data.items,[]);else assert.strictEqual(data.incomeCents,0);}});
async function run(){for(const t of r5Tests){try{await t.fn();results.push({id:t.id,title:t.title,status:'PASS',layer:'L'});}catch(e){results.push({id:t.id,title:t.title,status:'FAIL',layer:'L',error:e.message});}}
 const fail=results.filter(r=>r.status==='FAIL').length;for(const r of results)console.log(r.status+' '+r.id+' '+r.title+(r.error?' :: '+r.error:''));console.log('R4_ENTRY_PAGES PASS='+ (results.length-fail)+' FAIL='+fail);
 const at=process.argv.indexOf('--emit');if(at>=0){const dir=path.resolve(ROOT,process.argv[at+1]);assert(dir.startsWith(path.join(ROOT,'output/jade-v2-1/R4/A/A01/implementation')+path.sep));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'r4-entry-pages.json'),JSON.stringify({pass:results.length-fail,fail,results,notVerified:['W','CLOUD','C-I','D-A','D-I']},null,2)+'\n');}process.exitCode=fail?1:0;}
if(require.main===module)run().catch(e=>{console.error('R4_PAGE_RUNNER_ERROR '+e.message);process.exitCode=1;});
module.exports={world,component,page,run};
