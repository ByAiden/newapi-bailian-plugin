import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../plugin.js';
const flash = 'qwen-audio-3.0-tts-flash';
const plus = 'qwen-audio-3.0-tts-plus';
const short = 'qwen-audio-3.0-asr-flash';
test('Flash speech is selectable and streams audio', () => {
  assert.ok(p.meta.models.includes(flash) && p.servedModel(flash));
  const ctx = { path: '/v1/audio/speech', config: {} };
  const req = p.convertRequest(ctx, {model:flash, body:{model:flash,input:'你好'}});
  assert.equal(req.body.model, flash);
  assert.equal(req.stream,true);
  const out = p.convertStreamEvent({...ctx,state:req.state},{data:JSON.stringify({output:{audio:{data:'SUQz'},type:'sentence-synthesis'}})});
  assert.equal(out.chunks[0].bodyBase64,'SUQz');
});
const decode = (name, value) => p.native[name]({body:{kind:'json',value}});
const driver = intent => ({...intent,publicTaskId:'public',baseUrl:'https://example.com',config:{}});
test('native speech keeps signed audio private and settles vendor characters', () => {
  assert.equal(typeof p.native.createSpeech,'function');
  for (const model of [plus,flash]) {
    const body = {model,input:{text:'中A',voice:'Cherry'}};
    const ctx = driver(decode('createSpeech',body));
    assert.equal(ctx.model,model+'-native');
    assert.equal(p.extractUsage(ctx).characters,4);
    const req=p.buildSubmitRequest(ctx);
    assert.notEqual(req.responseType,'sse');
    assert.deepEqual(req.body,body);
    const link='https://'+host+'/1d/ab/20251218/audio.wav?Expires=1&OSSAccessKeyId=example&Signature=example';
    const reply=url=>({body:{output:{audio:{url}},usage:{characters:3}}});
    const result=p.parseSubmitResponse(ctx,reply(link));
    assert.throws(()=>p.parseSubmitResponse(ctx,reply('https://example.org/a.wav')));
    assert.equal(result.state.audioUrl,link);
    assert.doesNotMatch(JSON.stringify(result.taskData),/https/);
    const task={task_id:'public',status:'SUCCESS',data:result.taskData};
    assert.equal(p.native.speechCreated({},task).output.audio.url,'/v1/tasks/public/artifacts/audio/content');
    assert.equal(p.listArtifacts(task)[0].key,'audio');
    assert.deepEqual(p.buildContentRequest({...ctx,state:result.state,artifactKey:'audio'}),{url:link,method:'GET',credentialless:true});
    assert.deepEqual(p.extractUsageOnComplete(ctx,result.immediate,result.taskData),{characters:3});
    assert.throws(()=>decode('createSpeech',{...body,callback_url:'x'}));
    assert.throws(()=>p.buildSubmitRequest({...ctx,config:{upstreamType:'openai'}}));
  }
});
const url='https://media.example.org/demo.wav';
const msg={role:'user',content:[{type:'input_audio',input_audio:{data:url}}]};
test('shared generation endpoint reserves 300 seconds for one Qwen recording',()=>{
  const body={model:short,input:{messages:[msg]},parameters:{format:'wav',sample_rate:'16000'}};
  const ctx=driver(decode('createImage',body));
  assert.equal(ctx.model,short+'-native');
  assert.deepEqual(p.buildSubmitRequest(ctx).body,body);
  assert.match(p.buildSubmitRequest(ctx).url,/multimodal-generation/);
  assert.deepEqual(p.extractUsage(ctx),{seconds:300});
  const result=p.parseSubmitResponse(ctx,{body:{output:{sentence:{text:'abc',url:'private'}},usage:{duration:6},request_id:'private'}});
  assert.deepEqual(p.extractUsageOnComplete(ctx,result.immediate,result.taskData),{seconds:6});
  assert.deepEqual(result.taskData.output,{sentence:{text:'abc'}});
  assert.throws(()=>decode('createImage',{...body,input:{messages:[msg,msg]}}));
  assert.throws(()=>decode('createImage',{...body,parameters:{duration:1}}));
});
const recorded = model=>({model,input:{file_urls:[url]},parameters:{channel_id:[0]}});
test('recorded ASR holds the single-track maximum and forwards only documented fields',()=>{
  assert.equal(typeof p.native.createRecording,'function');
  for(const model of ['fun-asr','paraformer-v2']) {
    const body=recorded(model),ctx=driver(decode('createRecording',body));
    const req=p.buildSubmitRequest(ctx);
    assert.equal(req.headers['X-DashScope-Async'],'enable');
    assert.equal(req.url,ctx.baseUrl+'/api/v1/services/audio/asr/transcription');
    assert.deepEqual(req.body,body);
    assert.deepEqual(p.extractUsage(ctx),{seconds:43200});
    for(const bad of [{input:{file_urls:[url,url]}},{input:{file_urls:['file:///a']}},{parameters:{channel_id:[0,1]}},{parameters:{callback_url:url}},{duration:1}]) assert.throws(()=>decode('createRecording',{...body,...bad}));
    assert.throws(()=>p.parseSubmitResponse(ctx,{body:{code:'bad'}}));
    const sub=p.parseSubmitResponse(ctx,{body:{output:{task_id:'remote',task_status:'PENDING'}}});
    assert.equal(sub.taskId,'remote');
    assert.ok(!JSON.stringify(sub.taskData).includes('remote'));
  }
});
const host='dashscope-result-bj.oss-cn-beijing.aliyuncs.com';
const signed='https://'+host+'/pre/filetrans-16k/20240912/15%3A11/result-1.json?Expires=1&OSSAccessKeyId=example&Signature=example';
test('both gateways bill the task duration even with long silence',t=>{
  const ctx={model:'fun-asr',taskId:'remote',baseUrl:'https://example.com'};
  const body={output:{task_id:'remote',task_status:'SUCCEEDED',results:[{subtask_status:'SUCCEEDED',transcription_url:signed}]},usage:{duration:12}};
  const file={file_url:url,transcripts:[{content_duration_in_milliseconds:3720,text:'hello',extra:signed}]};
  const saved=globalThis.utils;
  t.after(()=>{globalThis.utils=saved;});
  const calls=[];
  globalThis.utils={fetch:r=>{calls.push(r);return {status:200,body:file};}};
  assert.equal(p.meta.fetchMode,'batch');
  const [mid]=p.parseBatchResult({tasks:[ctx]},body,{status:200});
  assert.deepEqual(calls,[{method:'GET',url:signed}]);
  assert.equal(mid.status,'SUCCESS');
  assert.doesNotMatch(JSON.stringify(mid.data),/remote|https|Signature/);
  const view=p.native.taskStatus({},{task_id:'middle',data:mid.data,status:mid.status});
  assert.equal(view.usage.duration,12);
  assert.equal(view.output.results[0].transcripts[0].content_duration_in_milliseconds,3720);
  const outer={...ctx,taskId:'middle',upstream:{kind:'new_api'}};
  const [end]=p.parseBatchResult({tasks:[outer]},view,{status:200});
  assert.equal(calls.length,1);
  for(const [task,result] of [[ctx,mid],[outer,end]]) {
    assert.deepEqual(p.extractUsageOnComplete(task,result,result.data),{seconds:12});
    assert.equal(p.extractUsageOnComplete(task,result,file),null);
    assert.doesNotMatch(JSON.stringify(p.native.taskStatus({},{task_id:'public',data:result.data,status:'SUCCESS'})),/remote|middle|https|Signature/);
  }
});
test('defer a recording if the fetch budget cannot cover its private download',t=>{
  const saved=globalThis.utils;
  t.after(()=>{globalThis.utils=saved;});
  const tasks=Array.from({length:4},(_,i)=>({taskId:'job'+i,model:'fun-asr',baseUrl:'https://example.com'}));
  const calls=[];
  globalThis.utils={unixNow:()=>2,fetch:r=>{
    calls.push(r.url);
    const output=r.url.endsWith('job3') ? {task_status:'SUCCEEDED',results:[{subtask_status:'SUCCEEDED',transcription_url:signed}]} : {task_status:'RUNNING'};
    return {status:200,body:{output,usage:{duration:12}}};
  }};
  const items=p.parseBatchResult({tasks},{},{status:200});
  assert.equal(calls.length,4);
  assert.equal(items.length,3);
  assert.doesNotMatch(JSON.stringify(items),/Signature|oss-cn/);
});
test('mixed polls isolate missing tasks and retain video responses under the fetch budget',t=>{
  const saved=globalThis.utils;
  t.after(()=>{globalThis.utils=saved;});
  const tasks=Array.from({length:6},(_,i)=>({taskId:'job'+i,model:i===0?'fun-asr':'wan3.0-video',baseUrl:'https://example.com',state:i===1?{lastPoll:1}:null}));
  const video={output:{task_status:'SUCCEEDED',video_url:'https://media.example.org/v.mp4'},usage:{duration:6}};
  const calls=[];
  globalThis.utils={unixNow:()=>2,fetch:r=>{calls.push(r.url);return r.url.endsWith('job0')?{status:404}:{status:200,body:video};}};
  const request=p.buildBatchQueryRequest(tasks[0],tasks);
  assert.ok(!request.url.includes('job0'));
  const results=p.parseBatchResult({tasks},{data:[]},{status:200});
  assert.equal(calls.length,4);
  assert.equal(results[0].status,'FAILURE');
  assert.equal(results[1].taskId,'job2');
  assert.equal(results[1].status,'SUCCESS');
  assert.deepEqual(results[1].data,video);
});
test('recording poll downloads only a signed result with no auth and redacts intermediate snapshots',()=>{
  const ctx={model:'fun-asr',taskId:'remote',baseUrl:'https://example.com'};
  const out={task_status:'SUCCEEDED',task_id:'remote',results:[{subtask_status:'SUCCEEDED',file_url:url,transcription_url:signed}]};
  const data={output:out,usage:{duration:12}};
  const step=p.parseTaskResult(ctx,data);
  assert.equal(step.status,'IN_PROGRESS');
  const req=p.buildQueryRequest({...ctx,state:step.state});
  assert.deepEqual(req,{url:signed,method:'GET',credentialless:true});
  for(const bad of [signed.replace(host,host+'.example.org'),signed.replace('https','http'),signed.split('?')[0],signed.replace('result-1','../x'),url]) {
    assert.equal(p.parseTaskResult(ctx,{...data,output:{...out,results:[{subtask_status:'SUCCEEDED',transcription_url:bad}]}}).status,'FAILURE');
  }
  for(const status of ['UNKNOWN','NEW']) assert.equal(p.parseTaskResult(ctx,{output:{task_status:status}}).status,'UNKNOWN');
  const task={task_id:'public',data,status:'IN_PROGRESS'};
  assert.doesNotMatch(JSON.stringify(p.native.taskStatus({},task)),/remote|https|SUCCEEDED/);
  const file={file_url:url,transcripts:[{content_duration_in_milliseconds:3720,text:'hello',extra:signed}]};
  const [done]=p.parseBatchResult({tasks:[{...ctx,state:step.state}]},file,{status:200});
  assert.equal(done.status,'SUCCESS');
  assert.equal(p.native.taskStatus({},{...task,data:file,status:'SUCCESS'}).usage,undefined);
  const view=p.native.taskStatus({},{...task,data:done.data,status:'SUCCESS'});
  assert.equal(view.output.task_id,'public');
  assert.equal(view.output.results[0].transcripts[0].text,'hello');
  assert.doesNotMatch(JSON.stringify(view),/remote|https/);
  assert.equal(view.usage.duration,12);
  assert.deepEqual(p.extractUsageOnComplete({...ctx,state:step.state},done,done.data),{seconds:12});
  assert.equal(p.parseTaskResult({...ctx,upstream:{kind:'new_api'}},view).status,'SUCCESS');
  assert.equal(p.parseTaskResult(ctx,{output:{...out,results:[{subtask_status:'FAILED'}]}}).status,'FAILURE');
});
test('model fetch appends routable audio ids and limits regional defaults',()=>{
 const list=(host,items=[])=>p.modelListReply({body:JSON.stringify({data:items.map(id=>({id}))})},null,'https://'+host).body.data.map(m=>m.id);
 const cn=list('dashscope.aliyuncs.com');
 for(const id of [flash,plus,short,...p.AUDIO_TASKS]) assert.ok(cn.includes(id));
 assert.ok(!list('dashscope-intl.aliyuncs.com').includes('paraformer-v2'));
 assert.deepEqual(list('workspace.example.org',[flash]),[flash,flash+'-native']);
});
test('host accepts both route identities and quantities above count and second limits',()=>{
  for(const id of [flash,plus,short]) {
    const route=p.meta.routes.find(r=>r.models?.includes(id+'-native'));
    assert.ok(route.models.includes(id));
  }
  for(const id of p.AUDIO_TASKS) assert.equal(Object.values(p.meta.usageProfiles.find(x=>x.models.includes(id)).schema)[0].unit,'credit');
});
test('speech upgrades the documented HTTP result to TLS and rejects unrelated query parameters',()=>{
  const ctx=driver(decode('createSpeech',{model:flash,input:{voice:'Cherry',text:'你好'}}));
  const link='http://'+host+'/1d/ab/20251218/d2033070/audio.wav?Expires=1&OSSAccessKeyId=example&Signature=example';
  const parse=url=>p.parseSubmitResponse(ctx,{body:{output:{audio:{url}},usage:{characters:4}}});
  assert.equal(parse(link).state.audioUrl,link.replace('http:','https:'));
  assert.throws(()=>parse(link.replace('http:','https:')+'&callback=x'));
});
test('failed or pending recording replies cannot echo upstream diagnostics or callbacks',()=>{
  const data={request_id:'remote',output:{task_status:'FAILED',task_id:'remote',message:'remote '+signed}};
  const task={task_id:'public',status:'FAILURE',data};
  assert.doesNotMatch(JSON.stringify(p.native.taskStatus({},task)),/remote|https/);
  assert.throws(()=>p.native.createRecording({body:{kind:'json',value:recorded('fun-asr')},requestHeaders:{'X-DashScope-Callback':url}}));
});
