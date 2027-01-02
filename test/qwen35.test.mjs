import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../plugin.js';
const model='qwen-image-3.5', baseUrl='https://ws1.cn-beijing.maas.aliyuncs.com';
const refs=Array.from({length:10},(_,i)=>`https://example.org/${i}.png`);
const ctx=requestBody=>({model,baseUrl,requestBody,publicTaskId:'public'});
const decode=(extra={},operation='generate')=>ctx(p.protocols.openai_image.decodeRequest({model,operation,body:{kind:'json',value:{model,prompt:'edit',...extra}}}).requestBody);
const usage={input_image_count:10,output_image_count:1,output_image_type:'qima_output_1k',input_image_type:'qima_input_1k'};
const reply=image=>({request_id:'private',output:{choices:[{message:{content:[{image}]}}]},usage});
test('private synchronous generation and continuous editing',()=>{
 const c=decode({image:refs,consistent_edit:true,prompt_extend_mode:'agent',size:'1500x1500'},'edit');
 const r=p.buildSubmitRequest(c);
 assert.equal(r.url,baseUrl+'/api/v1/services/aigc/multimodal-generation/generation');
 assert.deepEqual(r.body.parameters,{n:1,response_format:'b64_json',consistent_edit:true,prompt_extend_mode:'agent',size:'1500*1500'});
 assert.deepEqual(p.extractUsage(c),{image_count:1,input_image_count:10,output_image_type:'qima_output_1k'});
 assert.equal(p.buildSubmitRequest(decode({force_rgba:true})).body.parameters.force_rgba,true);
 for(const bad of [{image:refs.concat(refs[0])},{image:refs,consistent_edit:true,force_rgba:true},{consistent_edit:true},{force_rgba:'true'},{negative_prompt:'x'},{image:[]},{n:2},{size:'400x400'}]) assert.throws(()=>p.buildSubmitRequest(decode(bad)));
 const image='data:image/png;base64,YQ==';
 const parsed=p.parseSubmitResponse(c,{body:reply(image)});
 assert.doesNotMatch(JSON.stringify(parsed),/private/);
 assert.deepEqual(p.protocols.openai_image.render({},{data:parsed.taskData}).data,[{b64_json:'YQ=='}]);
 assert.equal(p.native.imageCreated({},{task_id:'public',data:parsed.taskData}).request_id,'public');
 for(const body of [reply(refs[0]),{code:'Failed',message:refs[0]},{}]) assert.throws(()=>p.parseSubmitResponse(c,{body}),e=>!e.message.includes('https'));
});
test('async two-layer editing uses private state and gateway artifacts',()=>{
 const input=decode({image:refs}).requestBody.input;
 const request={model,input,parameters:{n:6,size:'1501*1500'}};
 const outer={...ctx(request),upstream:{kind:'new_api'},baseUrl:'https://middle.example'};
 const sent=p.buildSubmitRequest(outer);
 assert.ok(sent.url.endsWith('/'+p.meta.key+'/api/v1/services/aigc/image-generation/generation'));
 const mid=ctx(p.native.createImageTask({body:{kind:'json',value:sent.body}}).requestBody);
 assert.equal(p.buildSubmitRequest(mid).headers['X-DashScope-Async'],'enable');
 assert.equal(p.extractUsage(mid).output_image_type,'qima_output_2k');
 const created=p.parseSubmitResponse(mid,{body:{output:{task_id:'private',task_status:'PENDING'}}});
 assert.doesNotMatch(JSON.stringify(created.taskData),/private/);
 const poll=(c,b)=>p.parseBatchResult({tasks:[{...c,taskId:'hidden'}]},b,{status:200})[0];
 const done=reply(refs[0]);done.output.task_status='SUCCEEDED';
 const result=poll(mid,done);
 assert.equal(result.status,'SUCCESS');
 assert.doesNotMatch(JSON.stringify(result.data),/https|private/);
 assert.deepEqual(p.listArtifacts(result).map(a=>a.key),['image-1']);
 assert.deepEqual(p.buildContentRequest({...mid,state:result.state,data:result.data,artifactKey:'image-1'}),{url:refs[0],method:'GET',credentialless:true});
 const view=p.native.taskStatus({},{...result,task_id:'middle'});
 const final=poll(outer,view);
 assert.equal(final.status,'SUCCESS');
 assert.deepEqual(p.extractUsageOnComplete(outer,final,final.data),{image_count:1,input_image_count:10,output_image_type:'qima_output_1k'});
 assert.equal(p.buildContentRequest({...outer,data:final.data,artifactKey:'image-1',upstreamTaskId:'middle'}).url,'https://middle.example/v1/tasks/middle/artifacts/image-1/content');
 assert.doesNotMatch(JSON.stringify(p.native.taskStatus({},{...final,task_id:'public'})),/middle|hidden|private|https/);
 for(const status of ['FAILED','CANCELED','SUCCEEDED','OTHER']) {
   const failed=poll(mid,{output:{task_status:status,message:refs[0]}});
   assert.equal(failed.status,status==='OTHER'?'UNKNOWN':'FAILURE');
   assert.doesNotMatch(JSON.stringify(failed),/https/);
 }
});
test('workspace and international defaults survive paging without a second host',()=>{
 for(const host of ['dashscope-intl.aliyuncs.com','ws1.us-east-1.maas.aliyuncs.com','ws1.ap-southeast-1.maas.aliyuncs.com']){
  const first=p.modelListReply({body:JSON.stringify({data:[{id:model}],last_id:'a/b',has_more:true})},null,'https://'+host+'/');
  assert.equal(first.next.path,'/compatible-mode/v1/models?after=a%2Fb');
  const ids=p.modelListReply({body:JSON.stringify({data:[{id:model},{id:'second'}]})},first.state).body.data.map(m=>m.id);
  assert.deepEqual(ids.slice(0,2),[model,'second']);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(ids.includes('happywan-prime-us'),host.includes('us-east-1'));
  assert.ok(!ids.includes('paraformer-v2') && ids.includes('qwen4-35b-a3b'));
 }
});
test('multipart edit caps uploads and preserves RGBA',()=>{
 const upload=size=>p.protocols.openai_image.decodeRequest({operation:'edit',model,body:{kind:'multipart',fields:{prompt:['leaf'],force_rgba:['true']},files:[{field:'image',mimeType:'image/png',size,ref:'request_file:image'}]}});
 const b=p.buildSubmitRequest(ctx(upload(20).requestBody)).body;
 assert.equal(b.parameters.force_rgba,true);
 assert.equal(b.input.messages[0].content[0].image.maxBytes,10485760);
 assert.throws(()=>upload(10485761));
});
