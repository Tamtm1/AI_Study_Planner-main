import { input,json } from './http.js';
import { evidenceStatements } from './learning-evidence.js';
import { parse,previewAllowed,learningCatalog,publishLearningContent,retireLearningContent } from './learning-content.js';
import { instantiateQuestion,scoreQuestion,aggregateScores,masterySignal,reviewDays } from './learning-scoring.js';

const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
const digest=async v=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v))))].map(b=>b.toString(16).padStart(2,'0')).join('');
const dateOnly=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
function localDate(instant,timezone){const value=typeof instant==='string'&&!/(?:Z|[+-]\d{2}:\d{2})$/i.test(instant)?`${instant}Z`:instant;
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
const addDays=(date,n)=>new Date(Date.parse(`${date}T00:00:00Z`)+n*86400000).toISOString().slice(0,10);
function midnight(date,timezone){
  const [year,month,day]=date.split('-').map(Number);const target=Date.UTC(year,month-1,day);let guess=target;
  const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  for(let i=0;i<4;i++){const p=Object.fromEntries(formatter.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
    const rendered=Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day),Number(p.hour),Number(p.minute),Number(p.second));
    const correction=target-rendered;if(!correction)break;guess+=correction;}
  return new Date(guess).toISOString();
}

async function taskOwner(env,p,write=false){
  return env.DB.prepare(`SELECT t.*,sp.student_id,sp.status AS plan_status,s.timezone,s.user_id,sub.name AS subject_name,
    lu.title AS unit_title,lu.estimated_minutes AS unit_minutes,lu.topic_id,v.status AS content_status,v.content_json,
    v.content_hash,v.source_manifest_json,v.version AS content_version
    FROM study_tasks t JOIN study_plans sp ON sp.id=t.study_plan_id JOIN students s ON s.id=sp.student_id
    JOIN users actor ON actor.id=? AND actor.is_active=1
    LEFT JOIN subjects sub ON sub.id=t.subject_id LEFT JOIN learning_units lu ON lu.id=t.learning_unit_id
    LEFT JOIN learning_unit_versions v ON v.id=t.learning_unit_version_id AND v.unit_id=lu.id
    WHERE t.id=? AND s.archived_at IS NULL AND
      ${write?"s.user_id=actor.id AND sp.status='active'":"(s.user_id=actor.id OR EXISTS(SELECT 1 FROM parent_student_links l JOIN parents pa ON pa.id=l.parent_id WHERE l.student_id=s.id AND pa.user_id=actor.id))"}`)
    .bind(p.actor_id,p.task_id).first();
}
async function attemptOwner(env,p,write=false){
  const a=await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(p.attempt_id).first();
  if(!a)return null;
  const task=await taskOwner(env,{actor_id:p.actor_id,task_id:a.task_id},write);
  if(!task||task.student_id!==a.student_id||task.learning_unit_version_id!==a.version_id)return null;
  return {a,task};
}
function contentAccessible(env,p,task,attempt=false){
  if(!task.learning_unit_id||!task.learning_unit_version_id||!task.content_json)return false;
  if(task.content_snapshot_hash&&task.content_snapshot_hash!==task.content_hash)return false;
  return task.content_status==='published'||(attempt&&task.content_status==='retired')||(task.content_status==='draft'&&previewAllowed(env,p));
}
function publicTask(t){return {id:t.id,title:t.title,subject_id:t.subject_id,subject_name:t.subject_name,status:t.status,task_type:t.task_type,
  estimated_minutes:t.estimated_minutes,scheduled_start:t.scheduled_start,scheduled_end:t.scheduled_end,learning_unit_id:t.learning_unit_id,
  learning_unit_version_id:t.learning_unit_version_id,completion_policy:t.completion_policy};}
function publicUnit(t){const c=parse(t.content_json,{});return {id:t.learning_unit_id,version_id:t.learning_unit_version_id,version:t.content_version,title:t.unit_title,
  objectives:c.objectives??[],prerequisites:c.prerequisites??[],blocks:c.blocks??[],estimated_minutes:t.unit_minutes,
  source_manifest:parse(t.source_manifest_json,[]),status:t.content_status==='draft'?'preview':t.content_status};}
function publicObjectiveScores(a){
  const scores=parse(a.objective_scores_json,[]);
  // Pre-0036 attempts retain their original JSON as history. A partial automatic
  // objective score cannot become a whole-objective grade while rubric is open.
  return ['pending','revision_requested'].includes(a.review_status)
    ?scores.map(score=>({...score,automatic_score:score.automatic_score??score.score,score:null})):scores;
}
async function publicAttempt(env,a){
  if(!a)return null;
  const responses=await env.DB.prepare('SELECT question_id,response_json,hint_count FROM learning_responses WHERE attempt_id=?').bind(a.id).all();
  const checkpoint=await env.DB.prepare('SELECT * FROM attempt_checkpoints WHERE attempt_id=?').bind(a.id).first();
  return {id:a.id,state:a.state,step:a.step,revision:a.revision,active_seconds:a.active_seconds,attempt_number:a.attempt_number,
    automatic_score:a.automatic_score,review_status:a.review_status,review_revision:a.review_revision,score_source:a.score_source,
    responses:responses.results.map(r=>({question_id:r.question_id,response:parse(r.response_json),hint_count:r.hint_count})),
    completed_blocks:parse(checkpoint?.completed_blocks_json,[]),drafts:parse(checkpoint?.draft_json,{}),score:a.score,
    objective_scores:publicObjectiveScores(a),next_review_at:a.next_review_at,mastery_status:a.mastery_status,
    assessment_locked:Boolean(a.assessment_started_at&&a.state==='in_progress')};
}
async function questionRows(env,versionId){return (await env.DB.prepare(`SELECT q.*,k.answer_json,template.template_json FROM question_items q
  JOIN question_answer_keys k ON k.question_id=q.id LEFT JOIN question_templates template ON template.question_id=q.id WHERE q.version_id=? ORDER BY q.order_index,q.id`).bind(versionId).all()).results;}
async function instanceRows(env,attemptId){return (await env.DB.prepare(`SELECT i.*,r.response_json,r.hint_count,r.score,r.correct,r.feedback_code
  FROM attempt_item_instances i LEFT JOIN learning_responses r ON r.attempt_id=i.attempt_id AND r.question_id=i.question_id
  WHERE i.attempt_id=? ORDER BY i.order_index,i.question_id`).bind(attemptId).all()).results;}
async function session(env,p){
  if(!p.actor_id||!p.task_id)return json({error:'invalid_input'},400);
  const task=await taskOwner(env,p);
  if(!task)return json({error:'not_found'},404);
  const a=await env.DB.prepare(`SELECT * FROM learning_attempts WHERE task_id=? ORDER BY
    CASE WHEN state IN ('in_progress','submitted') THEN 0 WHEN state='graded' THEN 1 ELSE 2 END,attempt_number DESC LIMIT 1`).bind(task.id).first();
  if(!contentAccessible(env,p,task,Boolean(a))){
    await env.DB.prepare("INSERT INTO learning_operations(id,student_id,kind,category) VALUES(?,?,'content_error','learning_content_unavailable')").bind(crypto.randomUUID(),task.student_id).run();
    return json({error:'learning_content_unavailable'},409);
  }
  const questions=a?(await instanceRows(env,a.id)).map(r=>parse(r.public_json)):(await questionRows(env,task.learning_unit_version_id)).map(r=>instantiateQuestion(r,parse(r.answer_json,{}),()=>0.999).question);
  return json({task:publicTask(task),unit:publicUnit(task),questions,attempt:await publicAttempt(env,a),completion_policy:task.completion_policy});
}

async function priorEvent(env,p,kind,hash){
  const event=await env.DB.prepare('SELECT * FROM learning_activity_events WHERE id=?').bind(p.event_id).first();
  if(!event)return null;
  if(event.kind!==kind||event.request_hash!==hash||(p.attempt_id&&event.attempt_id!==p.attempt_id))return json({error:'event_id_conflict'},409);
  const owned=await attemptOwner(env,{actor_id:p.actor_id,attempt_id:event.attempt_id});
  return owned?json({attempt:await publicAttempt(env,owned.a),idempotent:true}):json({error:'not_found'},404);
}
async function start(env,p){
  if(!p.actor_id||!p.task_id||!uuid(p.event_id))return json({error:'invalid_input'},400);
  const task=await taskOwner(env,p,true);
  if(!task)return json({error:'not_found'},404);
  const hash=await digest({action:'start',actor_id:p.actor_id,task_id:p.task_id,retry:Boolean(p.retry)});
  const prior=await priorEvent(env,p,'start',hash);if(prior)return prior;
  const existing=await env.DB.prepare('SELECT * FROM learning_attempts WHERE task_id=? ORDER BY attempt_number DESC LIMIT 1').bind(task.id).first();
  if(existing?.state==='in_progress'||existing?.state==='submitted'||(existing?.state==='graded'&&!p.retry))return json({attempt:await publicAttempt(env,existing),resumed:true});
  if(task.status==='completed'&&!p.retry){const graded=await env.DB.prepare("SELECT * FROM learning_attempts WHERE task_id=? AND state='graded' ORDER BY attempt_number DESC LIMIT 1").bind(task.id).first();
    if(graded)return json({attempt:await publicAttempt(env,graded),resumed:true});}
  if(!['pending','missed','in_progress','completed'].includes(task.status)||(!existing&&task.status==='completed'))return json({error:'task_state_conflict'},409);
  if(!contentAccessible(env,p,task,Boolean(existing)))return json({error:'learning_content_unavailable'},409);
  const today=localDate(new Date(),task.timezone),dayStart=midnight(today,task.timezone),dayEnd=midnight(addDays(today,1),task.timezone);
  const configuredLimit=Number(env.LEARNING_ATTEMPT_DAILY_LIMIT??5);
  const dailyLimit=Number.isInteger(configuredLimit)?Math.min(20,Math.max(1,configuredLimit)):5;
  const count=await env.DB.prepare('SELECT COUNT(*) AS count FROM learning_attempts WHERE task_id=? AND julianday(started_at)>=julianday(?) AND julianday(started_at)<julianday(?)').bind(task.id,dayStart,dayEnd).first();
  if(count.count>=dailyLimit)return json({error:'attempt_daily_limit',retry_after:dayEnd,limit:dailyLimit},429);
  const id=crypto.randomUUID(),token=crypto.randomUUID();
  const number=(existing?.attempt_number??0)+1;
  const rows=await questionRows(env,task.learning_unit_version_id);
  const priorItems=(await env.DB.prepare(`SELECT i.question_id,i.public_json FROM attempt_item_instances i
    JOIN learning_attempts a ON a.id=i.attempt_id JOIN study_tasks t ON t.id=a.task_id
    WHERE a.student_id=? AND t.learning_unit_id=? ORDER BY a.started_at DESC,a.attempt_number DESC LIMIT 800`)
    .bind(task.student_id,task.learning_unit_id).all()).results;
  if(task.completion_policy!=='activity_evidence'&&!rows.some(q=>q.stage==='exit'&&q.required&&q.type!=='short_answer'))return json({error:'invalid_learning_content'},409);
  const statements=[env.DB.prepare(`INSERT INTO learning_attempts(id,task_id,student_id,version_id,attempt_number,idempotency_key,mutation_token,step)
    SELECT ?,t.id,sp.student_id,t.learning_unit_version_id,?,?,?,'overview' FROM study_tasks t JOIN study_plans sp ON sp.id=t.study_plan_id
    JOIN students s ON s.id=sp.student_id WHERE t.id=? AND sp.status='active' AND s.user_id=? AND s.archived_at IS NULL
      AND t.status IN ('pending','missed','in_progress','completed')
      AND NOT EXISTS(SELECT 1 FROM learning_attempts a WHERE a.task_id=t.id AND (a.state IN ('in_progress','submitted') OR a.attempt_number>=?))
      AND (SELECT COUNT(*) FROM learning_attempts a WHERE a.task_id=t.id AND julianday(a.started_at)>=julianday(?) AND julianday(a.started_at)<julianday(?))<?
      AND NOT EXISTS(SELECT 1 FROM learning_activity_events e WHERE e.id=?)`)
    .bind(id,number,p.event_id,token,p.task_id,p.actor_id,number,dayStart,dayEnd,dailyLimit,p.event_id)];
  for(const row of rows){
    let key=parse(row.answer_json,{}),selected=row;
    const template=parse(row.template_json);
    let variantId=null;
    if(template?.variants?.length){
      const recent=priorItems.filter(i=>i.question_id===row.id).map(i=>parse(i.public_json,{}));
      const variants=template.variants.map((variant,index)=>({variant,id:`${row.id}:variant:${index}`}));
      const unused=variants.filter(v=>!recent.some(q=>q.variant_id===v.id||q.prompt===v.variant.presentation.prompt));
      const oldest=[...variants].sort((a,b)=>{
        const last=v=>{const index=recent.findIndex(q=>q.variant_id===v.id||q.prompt===v.variant.presentation.prompt);return index<0?Infinity:index;};
        return last(b)-last(a);
      });
      const selectedVariant=unused.length?unused[Math.floor(Math.random()*unused.length)]:oldest[0];
      const variant=selectedVariant.variant;variantId=selectedVariant.id;
      selected={...row,presentation_json:JSON.stringify({...parse(row.presentation_json,{}),...variant.presentation})};
      key={...key,...variant.answer_key};
      if(row.type==='short_fill'&&variant.answer_key.answer!==undefined&&!variant.answer_key.accepted_answers)
        key.accepted_answers=Array.isArray(variant.answer_key.answer)?variant.answer_key.answer:[variant.answer_key.answer];
    }
    const instance=instantiateQuestion(selected,key);
    if(variantId)instance.question.variant_id=variantId;
    statements.push(env.DB.prepare(`INSERT INTO attempt_item_instances(attempt_id,question_id,public_json,grading_json,order_index)
      SELECT id,?,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?`)
      .bind(row.id,JSON.stringify(instance.question),JSON.stringify(instance.key),row.order_index,id,token));
  }
  statements.push(env.DB.prepare(`INSERT INTO attempt_checkpoints(attempt_id,step) SELECT id,'overview' FROM learning_attempts WHERE id=? AND mutation_token=?`).bind(id,token));
  statements.push(env.DB.prepare(`INSERT INTO learning_activity_events(id,attempt_id,kind,request_hash,command_token)
    SELECT ?,id,'start',?,? FROM learning_attempts WHERE id=? AND mutation_token=?`).bind(p.event_id,hash,token,id,token));
  statements.push(env.DB.prepare(`UPDATE study_tasks SET status='in_progress',started_at=COALESCE(started_at,datetime('now')),updated_at=datetime('now')
    WHERE id=? AND status IN ('pending','missed') AND EXISTS(SELECT 1 FROM learning_attempts a WHERE a.id=? AND a.mutation_token=?)`).bind(task.id,id,token));
  await env.DB.batch(statements);
  const attempt=await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(id).first();
  if(!attempt){
    const retry=await priorEvent(env,p,'start',hash);if(retry)return retry;
    const active=await env.DB.prepare("SELECT * FROM learning_attempts WHERE task_id=? AND state IN ('in_progress','submitted')").bind(task.id).first();
    return active?json({attempt:await publicAttempt(env,active),resumed:true}):json({error:'attempt_state_conflict'},409);
  }
  return json({attempt:await publicAttempt(env,attempt),resumed:false},201);
}

async function mutation(env,p,kind,validate,statementsFor,updateExtras={sql:'',args:[]},requireContent=true){
  if(!p.actor_id||!p.attempt_id||!uuid(p.event_id)||(p.revision!==undefined&&(!Number.isInteger(p.revision)||p.revision<0)))return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  const {a,task}=owned;
  if(requireContent&&!contentAccessible(env,p,task,true))return json({error:'learning_content_unavailable'},409);
  const {event_id,revision,...payload}=p;
  const hash=await digest({kind,...payload});
  const prior=await priorEvent(env,p,kind,hash);if(prior)return prior;
  if(a.state!=='in_progress')return json({error:'attempt_state_conflict'},409);
  const invalid=await validate(owned);if(invalid)return invalid;
  const token=crypto.randomUUID();
  const statements=[env.DB.prepare(`UPDATE learning_attempts SET revision=revision+1,mutation_token=? ${updateExtras.sql}
    WHERE id=? AND state='in_progress' AND revision=? AND NOT EXISTS(SELECT 1 FROM learning_activity_events WHERE id=?)`)
    .bind(token,...updateExtras.args,a.id,p.revision??a.revision,p.event_id),
    env.DB.prepare(`INSERT INTO learning_activity_events(id,attempt_id,kind,request_hash,payload_json,command_token)
      SELECT ?,id,?,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?`)
      .bind(p.event_id,kind,hash,JSON.stringify({question_id:p.question_id??null,step:p.step??null}),token,a.id,token),
    ...await statementsFor(owned,token)];
  await env.DB.batch(statements);
  const event=await env.DB.prepare('SELECT id FROM learning_activity_events WHERE id=? AND command_token=?').bind(p.event_id,token).first();
  if(!event){const retry=await priorEvent(env,p,kind,hash);return retry??json({error:'attempt_revision_conflict',revision:(await env.DB.prepare('SELECT revision FROM learning_attempts WHERE id=?').bind(a.id).first())?.revision},409);}
  return json({attempt:await publicAttempt(env,await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(a.id).first()),idempotent:false});
}

export async function abandonLearningAttempt(env,p){
  if(p.feedback_note!==undefined&&p.feedback_note!==null&&(typeof p.feedback_note!=='string'||p.feedback_note.length>1000))return json({error:'invalid_input'},400);
  return mutation(env,p,'abandon',async()=>null,async({a,task},token)=>[
    env.DB.prepare("UPDATE learning_attempts SET state='abandoned' WHERE id=? AND mutation_token=?").bind(a.id,token),
    env.DB.prepare(`UPDATE study_tasks SET status='skipped',skipped_at=datetime('now'),updated_at=datetime('now')
      WHERE id=? AND status IN ('pending','missed','in_progress') AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=? AND state='abandoned')`)
      .bind(task.id,a.id,token),
    env.DB.prepare(`INSERT INTO task_histories(id,task_id,student_id,status,idempotency_key,command_token,feedback_note)
      SELECT ?,task_id,student_id,'skipped',?,?,? FROM learning_attempts WHERE id=? AND mutation_token=? AND state='abandoned'`)
      .bind(crypto.randomUUID(),p.event_id,token,p.feedback_note?.trim()||'Học sinh chủ động bỏ phiên; không ghi nhận mastery.',a.id,token)
  ],{sql:'',args:[]},false);
}

// Heartbeats update timing only, independently from answer/checkpoint revisions.
// A server lease prevents two devices from adding the same interval twice.
async function heartbeat(env,p){
  if(!uuid(p.event_id)||!uuid(p.client_id)||typeof p.active!=='boolean'||
    !Number.isInteger(p.elapsed_seconds)||p.elapsed_seconds<0||p.elapsed_seconds>35)return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  const {a}=owned,now=new Date().toISOString();
  const hash=await digest({kind:'heartbeat',actor_id:p.actor_id,attempt_id:p.attempt_id,client_id:p.client_id,active:p.active,elapsed_seconds:p.elapsed_seconds});
  const prior=await priorEvent(env,p,'heartbeat',hash);if(prior)return prior;
  if(a.state!=='in_progress')return json({error:'attempt_state_conflict'},409);
  const last=a.timing_last_seen_at?Date.parse(a.timing_last_seen_at):null;
  const age=last===null?Infinity:Math.max(0,Math.floor((Date.parse(now)-last)/1000));
  if(a.timing_client_id&&a.timing_client_id!==p.client_id&&age<45&&a.timing_active)return json({error:'attempt_timing_lease_conflict'},409);
  const seconds=a.timing_client_id===p.client_id&&a.timing_active&&age<=45?Math.min(age,p.elapsed_seconds,35):0;
  const token=crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(`UPDATE learning_attempts SET active_seconds=MIN(86400,active_seconds+?),timing_client_id=?,timing_last_seen_at=?,timing_active=?,timing_event_id=?
      WHERE id=? AND state='in_progress' AND timing_event_id IS ?
      AND NOT EXISTS(SELECT 1 FROM learning_activity_events WHERE id=?)`)
      .bind(seconds,p.client_id,now,Number(p.active),p.event_id,a.id,a.timing_event_id,p.event_id),
    env.DB.prepare(`INSERT INTO learning_activity_events(id,attempt_id,kind,request_hash,payload_json,command_token)
      SELECT ?,id,'heartbeat',?,?,? FROM learning_attempts WHERE id=? AND timing_event_id=? AND timing_client_id=?
      AND NOT EXISTS(SELECT 1 FROM learning_activity_events WHERE id=?)`)
      .bind(p.event_id,hash,JSON.stringify({active:p.active,seconds}),token,a.id,p.event_id,p.client_id,p.event_id)
  ]);
  const event=await env.DB.prepare('SELECT command_token FROM learning_activity_events WHERE id=?').bind(p.event_id).first();
  if(event?.command_token!==token)return await priorEvent(env,p,'heartbeat',hash)??json({error:'attempt_timing_lease_conflict'},409);
  const current=await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(a.id).first();
  return json({active_seconds:current.active_seconds,idempotent:false});
}

function rubricCriteria(key){
  const rubric=key.rubric;
  const rows=Array.isArray(rubric)?rubric:typeof rubric==='object'&&rubric?rubric.criteria??[rubric]:[{text:String(rubric??'')}];
  return rows.map((row,index)=>({key:String(row.key??`criterion-${index+1}`),text:String(row.text??row.criterion??row.description??''),
    max_score:Number.isFinite(Number(row.max_score))&&Number(row.max_score)>0?Number(row.max_score):1}));
}
async function parentAttempt(env,p){
  const owned=await attemptOwner(env,p);if(!owned)return null;
  const link=await env.DB.prepare(`SELECT u.id FROM users u JOIN parents pa ON pa.user_id=u.id
    JOIN parent_student_links l ON l.parent_id=pa.id WHERE u.id=? AND u.is_active=1 AND u.role='parent' AND l.student_id=?`)
    .bind(p.actor_id,owned.a.student_id).first();
  return link?owned:null;
}
async function reviewDetails(env,p){
  const owned=await parentAttempt(env,p);if(!owned)return json({error:'not_found'},404);
  if(owned.a.state!=='graded')return json({error:'result_not_ready'},409);
  const questions=(await instanceRows(env,owned.a.id)).filter(r=>{const q=parse(r.public_json,{});return q.stage==='exit'&&q.type==='short_answer'&&q.required;})
    .map(r=>({question_id:r.question_id,prompt:parse(r.public_json,{}).prompt,response:parse(r.response_json),criteria:rubricCriteria(parse(r.grading_json,{}))}));
  const history=(await env.DB.prepare(`SELECT id,decision,revision,rubric_version,criteria_json,note,created_at FROM learning_attempt_reviews WHERE attempt_id=? ORDER BY revision`)
    .bind(owned.a.id).all()).results.map(({criteria_json,...r})=>({...r,criteria:parse(criteria_json,[]),source:'parent-rubric-v1'}));
  return json({attempt_id:owned.a.id,version_id:owned.a.version_id,content_hash:owned.task.content_hash,
    review_status:owned.a.review_status,revision:owned.a.review_revision,questions,history});
}
async function review(env,p){
  if(!uuid(p.event_id)||!uuid(p.attempt_id)||!Number.isInteger(p.revision)||p.revision<0||
    !['completed','revision_requested'].includes(p.decision)||typeof p.note!=='string'||p.note.trim().length>2000||
    !Array.isArray(p.criteria)||p.criteria.length>200)return json({error:'invalid_input'},400);
  const owned=await parentAttempt(env,p);if(!owned)return json({error:'not_found'},404);
  const {a,task}=owned;
  const hash=await digest({actor_id:p.actor_id,attempt_id:p.attempt_id,revision:p.revision,version_id:p.version_id,decision:p.decision,criteria:p.criteria,note:p.note});
  const prior=await env.DB.prepare('SELECT * FROM learning_attempt_reviews WHERE id=?').bind(p.event_id).first();
  if(prior)return prior.attempt_id===a.id&&prior.request_hash===hash?json({attempt:await publicAttempt(env,a),idempotent:true}):json({error:'event_id_conflict'},409);
  if(a.state!=='graded'||a.review_status!=='pending'||a.review_revision!==p.revision||a.version_id!==p.version_id||a.evidence_recorded||task.completion_policy==='activity_evidence')return json({error:'review_state_conflict'},409);
  if(p.decision==='revision_requested'&&!p.note.trim())return json({error:'review_note_required'},422);
  const rows=await instanceRows(env,a.id);
  const pending=rows.filter(r=>{const q=parse(r.public_json,{});return q.stage==='exit'&&q.type==='short_answer'&&q.required;});
  if(!pending.length)return json({error:'review_not_required'},409);
  const expected=pending.flatMap(r=>rubricCriteria(parse(r.grading_json,{})).map(c=>({...c,question_id:r.question_id})));
  if(p.decision==='completed'&&(p.criteria.length!==expected.length||expected.some(c=>{
    const matches=p.criteria.filter(v=>v.question_id===c.question_id&&v.key===c.key);
    return matches.length!==1||typeof matches[0].score!=='number'||!Number.isFinite(matches[0].score)||matches[0].score<0||matches[0].score>c.max_score;
  })))return json({error:'invalid_rubric_scores'},422);
  if(p.decision==='revision_requested'&&p.criteria.length)return json({error:'invalid_rubric_scores'},422);
  const items=rows.map(row=>{
    const question=parse(row.public_json,{}),key=parse(row.grading_json,{}),response=parse(row.response_json);
    let grade=scoreQuestion(question,key,response);
    if(p.decision==='completed'&&pending.some(r=>r.question_id===row.question_id)){
      const criteria=expected.filter(c=>c.question_id===row.question_id),max=criteria.reduce((n,c)=>n+c.max_score,0);
      const score=100*criteria.reduce((n,c)=>n+p.criteria.find(v=>v.question_id===c.question_id&&v.key===c.key).score,0)/max;
      grade={score,correct:score>=70,feedback_code:score>=70?'parent_rubric_reviewed':`objective:${question.objective_key}`};
    }
    return {row,question,key,response,hint_count:row.hint_count??0,grade};
  });
  const scored=aggregateScores(items),now=new Date().toISOString(),today=localDate(now,task.timezone);
  const previous=await env.DB.prepare('SELECT * FROM student_unit_progress WHERE student_id=? AND unit_id=?').bind(a.student_id,task.learning_unit_id).first();
  // Use the submission day for anti-farming: reviewing two submissions together cannot raise mastery twice.
  const evidenceTime=a.submitted_at??now,evidenceDay=localDate(evidenceTime,task.timezone);
  const sameDay=Boolean(previous?.last_studied_at&&localDate(previous.last_studied_at,task.timezone)>=evidenceDay);
  const signal=masterySignal(scored.evidence_score,100,a.confidence??3);
  const next=sameDay?previous.next_review_at:addDays(today,reviewDays(signal,false));
  const token=crypto.randomUUID();
  const statements=[env.DB.prepare(`UPDATE learning_attempts SET review_status=?,review_revision=review_revision+1,mutation_token=?,
    score=?,objective_scores_json=?,mastery_status=?,next_review_at=?,evidence_recorded=?,score_source='parent-rubric-v1'
    WHERE id=? AND state='graded' AND review_status='pending' AND review_revision=? AND evidence_recorded=0
    AND NOT EXISTS(SELECT 1 FROM learning_attempt_reviews WHERE id=?)`)
    .bind(p.decision,token,p.decision==='completed'?scored.score:null,JSON.stringify(p.decision==='completed'?scored.objective_scores:parse(a.objective_scores_json,[])),
      p.decision==='completed'?'provisional':'needs_review',p.decision==='completed'?next:null,Number(p.decision==='completed'),a.id,p.revision,p.event_id),
    env.DB.prepare(`INSERT INTO learning_attempt_reviews(id,attempt_id,version_id,content_hash,reviewer_user_id,decision,revision,criteria_json,note,request_hash,command_token)
      SELECT ?,id,version_id,?,?,?,?,?,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?`)
      .bind(p.event_id,task.content_hash,p.actor_id,p.decision,p.revision+1,JSON.stringify(p.criteria),p.note.trim(),hash,token,a.id,token)];
  if(p.decision==='completed'){
    for(const item of items.filter(i=>pending.some(r=>r.question_id===i.question.id)))statements.push(env.DB.prepare(`UPDATE learning_responses SET score=?,correct=?,feedback_code=?
      WHERE attempt_id=? AND question_id=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=?)`)
      .bind(item.grade.score,Number(item.grade.correct),item.grade.feedback_code,a.id,item.question.id,a.id,token));
    statements.push(...evidenceStatements(env,{a,task,scored,items,confidence:a.confidence??3,now:evidenceTime,next,signal,
      delayed:false,confirmed:false,sameDay,today,token,source:'parent-rubric-v1'}));
  }
  await env.DB.batch(statements);
  const recorded=await env.DB.prepare('SELECT * FROM learning_attempt_reviews WHERE id=?').bind(p.event_id).first();
  if(!recorded||recorded.command_token!==token){
    if(recorded?.request_hash===hash)return json({attempt:await publicAttempt(env,await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(a.id).first()),idempotent:true});
    return json({error:'review_state_conflict'},409);
  }
  return json({attempt:await publicAttempt(env,await env.DB.prepare('SELECT * FROM learning_attempts WHERE id=?').bind(a.id).first()),idempotent:false});
}

async function checkpoint(env,p){
  const steps=['overview','objectives','warmup','lesson','learn','practice','exit','reflection','result'];
  if(!steps.includes(p.step)||!Array.isArray(p.completed_blocks)||p.completed_blocks.length>40||
    !p.completed_blocks.every(v=>typeof v==='string'&&v.length<=100)||typeof(p.drafts??{})!=='object'||Array.isArray(p.drafts??{})||JSON.stringify(p.drafts??{}).length>10000)return json({error:'invalid_input'},400);
  let blocks=[];
  return mutation(env,p,'checkpoint',async({a,task})=>{
    const valid=new Set(parse(task.content_json,{}).blocks?.map(b=>b.id)??[]);
    if(p.completed_blocks.some(id=>!valid.has(id)))return json({error:'unknown_content_block'},422);
    const previous=await env.DB.prepare('SELECT * FROM attempt_checkpoints WHERE attempt_id=?').bind(a.id).first();
    blocks=[...new Set([...parse(previous?.completed_blocks_json,[]),...p.completed_blocks])];
    return null;
  },async({a},token)=>[
    env.DB.prepare(`UPDATE learning_attempts SET step=?,
      assessment_started_at=CASE WHEN ?='exit' THEN COALESCE(assessment_started_at,datetime('now')) ELSE assessment_started_at END
      WHERE id=? AND mutation_token=?`).bind(p.step,p.step,a.id,token),
    env.DB.prepare(`UPDATE attempt_checkpoints SET step=?,completed_blocks_json=?,draft_json=?,updated_at=datetime('now')
      WHERE attempt_id=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=?)`)
      .bind(p.step,JSON.stringify(blocks),JSON.stringify(p.drafts??{}),a.id,a.id,token)]);
}
async function response(env,p){
  if(!p.question_id||p.response===undefined||p.response===null||JSON.stringify(p.response).length>4000)return json({error:'invalid_input'},400);
  let exit=false;
  return mutation(env,p,'response',async({a})=>{
    const row=await env.DB.prepare('SELECT public_json FROM attempt_item_instances WHERE attempt_id=? AND question_id=?').bind(a.id,p.question_id).first();
    if(!row)return json({error:'question_not_found'},404);
    exit=parse(row.public_json,{}).stage==='exit';
    return null;
  },async({a},token)=>[
    env.DB.prepare(`INSERT INTO learning_responses(attempt_id,question_id,response_json,sequence)
      SELECT id,?,?,1 FROM learning_attempts WHERE id=? AND mutation_token=?
      ON CONFLICT(attempt_id,question_id) DO UPDATE SET response_json=excluded.response_json,sequence=learning_responses.sequence+1,updated_at=datetime('now')`)
      .bind(p.question_id,JSON.stringify(p.response),a.id,token),
    env.DB.prepare(`UPDATE learning_attempts SET assessment_started_at=CASE WHEN ? THEN COALESCE(assessment_started_at,datetime('now')) ELSE assessment_started_at END
      WHERE id=? AND mutation_token=?`).bind(Number(exit),a.id,token)]);
}
async function hint(env,p){
  let hintText='',hintIndex=0;
  const result=await mutation(env,p,'hint',async({a})=>{
    const row=await env.DB.prepare(`SELECT i.public_json,i.grading_json,COALESCE(r.hint_count,0) AS hint_count FROM attempt_item_instances i
      LEFT JOIN learning_responses r ON r.attempt_id=i.attempt_id AND r.question_id=i.question_id WHERE i.attempt_id=? AND i.question_id=?`).bind(a.id,p.question_id).first();
    if(!row)return json({error:'question_not_found'},404);
    if(a.assessment_started_at||parse(row.public_json,{}).stage==='exit')return json({error:'assessment_hint_unavailable'},409);
    const hints=parse(row.grading_json,{}).hints??[];
    if(row.hint_count>=3||row.hint_count>=hints.length)return json({error:'no_more_hints'},409);
    hintIndex=row.hint_count+1;hintText=hints[row.hint_count];return null;
  },async({a},token)=>[env.DB.prepare(`INSERT INTO learning_responses(attempt_id,question_id,hint_count)
    SELECT id,?,1 FROM learning_attempts WHERE id=? AND mutation_token=?
    ON CONFLICT(attempt_id,question_id) DO UPDATE SET hint_count=MIN(3,learning_responses.hint_count+1),updated_at=datetime('now')`)
    .bind(p.question_id,a.id,token),
    env.DB.prepare('UPDATE learning_activity_events SET payload_json=? WHERE id=? AND command_token=?')
      .bind(JSON.stringify({question_id:p.question_id,hint_count:hintIndex}),p.event_id,token)]);
  if(result.status!==200)return result;
  const value=await result.json();
  if(value.idempotent){
    // Resolve the static hint without increasing its counter on retries.
    const row=await env.DB.prepare('SELECT grading_json FROM attempt_item_instances WHERE attempt_id=? AND question_id=?').bind(p.attempt_id,p.question_id).first();
    const event=await env.DB.prepare('SELECT payload_json FROM learning_activity_events WHERE id=?').bind(p.event_id).first();
    hintIndex=parse(event?.payload_json,{}).hint_count??1;
    hintText=parse(row?.grading_json,{}).hints?.[hintIndex-1]??'';
  }
  return json({...value,text:hintText,hint:hintText,hint_count:hintIndex});
}

async function submit(env,p){
  const confidence=p.confidence_rating??3,difficulty=p.difficulty_rating??3;
  if(!Number.isInteger(confidence)||confidence<1||confidence>5||!Number.isInteger(difficulty)||difficulty<1||difficulty>5)return json({error:'invalid_input'},400);
  let scored,items,next,signal,delayed=false,confirmed=false,sameDay=false,previous=null,requiresReview=false;
  const now=new Date().toISOString();
  return mutation(env,p,'submit',async({a,task})=>{
    const rows=await instanceRows(env,a.id);
    items=rows.map(row=>({row,question:parse(row.public_json,{}),key:parse(row.grading_json,{}),response:parse(row.response_json),hint_count:row.hint_count??0}));
    const missing=items.filter(i=>i.question.required&&(i.response===null||(typeof i.response==='string'&&!i.response.trim())||(Array.isArray(i.response)&&!i.response.length)));
    if(missing.length)return json({error:'required_responses_missing',question_ids:missing.map(i=>i.question.id)},422);
    const checkpoint=await env.DB.prepare('SELECT completed_blocks_json FROM attempt_checkpoints WHERE attempt_id=?').bind(a.id).first();
    const required=parse(task.content_json,{}).blocks?.filter(b=>b.required!==false).map(b=>b.id)??[];
    const completed=parse(checkpoint?.completed_blocks_json,[]);
    const missingBlocks=required.filter(id=>!completed.includes(id));
    if(missingBlocks.length)return json({error:'required_blocks_missing',block_ids:missingBlocks},422);
    items=items.map(i=>({...i,grade:scoreQuestion(i.question,i.key,i.response)}));
    scored=aggregateScores(items);
    if(task.completion_policy==='activity_evidence')scored={score:null,evidence_score:null,objective_scores:[]};
    requiresReview=task.completion_policy!=='activity_evidence'&&items.some(i=>i.question.stage==='exit'&&i.question.required&&i.grade.score===null);
    previous=await env.DB.prepare('SELECT * FROM student_unit_progress WHERE student_id=? AND unit_id=?').bind(task.student_id,task.learning_unit_id).first();
    const today=localDate(now,task.timezone);
    sameDay=previous?.last_studied_at&&localDate(previous.last_studied_at,task.timezone)===today;
    delayed=Boolean(previous?.last_studied_at&&previous?.next_review_at&&previous.next_review_at<=today&&!sameDay&&Date.parse(now)-Date.parse(previous.last_studied_at)>=86400000);
    confirmed=delayed&&scored.score>=70&&scored.objective_scores.every(o=>o.score>=70)&&!requiresReview;
    signal=scored.evidence_score===null?null:masterySignal(scored.evidence_score,100,confidence);
    next=signal===null?null:sameDay?previous.next_review_at:addDays(today,reviewDays(signal,confirmed));
    return null;
  },async({a,task},token)=>{
    const statements=[env.DB.prepare(`UPDATE learning_attempts SET state='graded',submitted_at=?,graded_at=?,score=?,confidence=?,difficulty=?,objective_scores_json=?,
      next_review_at=?,mastery_status=?,automatic_score=?,review_status=?,evidence_recorded=?,scorer_version='deterministic-v2-review' WHERE id=? AND mutation_token=?`)
      .bind(now,now,requiresReview?null:scored.score,confidence,difficulty,JSON.stringify(scored.objective_scores.map(({key,score})=>({key,score:requiresReview?null:score,automatic_score:score}))),requiresReview?null:next,
        task.completion_policy==='activity_evidence'?'not_assessed':requiresReview?'needs_review':confirmed?'confirmed':'provisional',scored.score,requiresReview?'pending':'none',Number(signal!==null&&!requiresReview),a.id,token)];
    for(const i of items){
      statements.push(env.DB.prepare(`UPDATE learning_responses SET correct=?,score=?,feedback_code=?,updated_at=datetime('now')
        WHERE attempt_id=? AND question_id=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=?)`)
        .bind(i.grade.correct===null?null:Number(i.grade.correct),i.grade.score,i.grade.feedback_code,a.id,i.question.id,a.id,token));
    }
    const evidenceEligible=signal!==null&&!requiresReview;
    if(evidenceEligible){
      statements.push(...evidenceStatements(env,{a,task,scored,items,confidence,now,next,signal,delayed,confirmed,sameDay,today:localDate(now,task.timezone),token}));
    }
    statements.push(env.DB.prepare(`UPDATE study_tasks SET status='completed',completed_at=COALESCE(completed_at,?),
      actual_minutes=CASE WHEN completed_at IS NOT NULL THEN actual_minutes ELSE CAST((SELECT active_seconds FROM learning_attempts WHERE id=?)/60 AS INTEGER) END,updated_at=datetime('now')
      WHERE id=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=? AND state='graded')`)
      .bind(now,a.id,task.id,a.id,token));
    statements.push(env.DB.prepare(`INSERT INTO task_histories(id,task_id,student_id,status,actual_minutes,difficulty_rating,confidence_rating,completed_at,idempotency_key,command_token)
      SELECT ?,task_id,student_id,'completed',CAST(active_seconds/60 AS INTEGER),difficulty,confidence,graded_at,?,? FROM learning_attempts
      WHERE id=? AND mutation_token=? AND NOT EXISTS(SELECT 1 FROM task_histories WHERE task_id=? AND status='completed')`)
      .bind(crypto.randomUUID(),p.event_id,token,a.id,token,task.id));
    return statements;
  });
}

async function readAttempt(env,p,result=false){
  if(!p.actor_id||!p.attempt_id)return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p);if(!owned)return json({error:'not_found'},404);
  const {a,task}=owned;
  if(!result){
    if(!contentAccessible(env,p,task,true))return json({error:'learning_content_unavailable'},409);
    return json({task:publicTask(task),unit:publicUnit(task),questions:(await instanceRows(env,a.id)).map(r=>parse(r.public_json)),attempt:await publicAttempt(env,a),completion_policy:task.completion_policy});
  }
  if(a.state!=='graded')return json({error:'result_not_ready'},409);
  const rows=await instanceRows(env,a.id);
  const progress=await env.DB.prepare('SELECT mastery,mastery_status,next_review_at FROM student_unit_progress WHERE student_id=? AND unit_id=?').bind(a.student_id,task.learning_unit_id).first();
  const reviews=(await env.DB.prepare('SELECT decision,note,created_at,rubric_version FROM learning_attempt_reviews WHERE attempt_id=? ORDER BY revision').bind(a.id).all()).results;
  return json({attempt_id:a.id,state:a.state,score:a.score,automatic_score:a.automatic_score,review_status:a.review_status,score_source:a.score_source,
    active_seconds:a.active_seconds,attempt_number:a.attempt_number,reviews,objective_scores:publicObjectiveScores(a),
    questions:rows.map(r=>{const q=parse(r.public_json,{}),key=parse(r.grading_json,{});
      const presentation=Object.fromEntries(['type','options','items','left_items','right_items','unit'].filter(field=>q[field]!==undefined).map(field=>[field,q[field]]));
      return {question_id:r.question_id,prompt:q.prompt,response:parse(r.response_json),...presentation,
        correct:r.correct===null?null:Boolean(r.correct),score:r.score,explanation:key.explanation??'',hint_count:r.hint_count??0};}),
    mastery:a.mastery_status==='needs_review'?null:progress?.mastery??null,next_review_at:a.mastery_status==='needs_review'?null:progress?.next_review_at??a.next_review_at,
    mastery_status:a.mastery_status==='needs_review'?'needs_review':progress?.mastery_status??a.mastery_status});
}

async function report(env,p){
  if(!p.actor_id||!p.student_id||!dateOnly(p.from_date)||!dateOnly(p.to_date)||p.from_date>p.to_date)return json({error:'invalid_input'},400);
  const allowed=await env.DB.prepare(`SELECT s.id,s.timezone FROM students s JOIN users u ON u.id=? AND u.is_active=1 WHERE s.id=? AND s.archived_at IS NULL AND
    (s.user_id=u.id OR EXISTS(SELECT 1 FROM parent_student_links l JOIN parents pa ON pa.id=l.parent_id WHERE l.student_id=s.id AND pa.user_id=u.id))`).bind(p.actor_id,p.student_id).first();
  if(!allowed)return json({error:'not_found'},404);
  const rows=(await env.DB.prepare(`SELECT a.id AS attempt_id,a.task_id,t.title,sub.name AS subject_name,a.score,a.automatic_score,a.review_status,a.score_source,a.attempt_number,a.active_seconds,a.state,a.mastery_status,a.next_review_at,a.graded_at AS completed_at,a.started_at,
    COALESCE((SELECT SUM(r.hint_count) FROM learning_responses r WHERE r.attempt_id=a.id),0) AS hint_count
    FROM learning_attempts a JOIN study_tasks t ON t.id=a.task_id LEFT JOIN subjects sub ON sub.id=t.subject_id
    WHERE a.student_id=? AND substr(a.started_at,1,10)>=? AND substr(a.started_at,1,10)<=? ORDER BY a.started_at DESC,a.id DESC`)
    .bind(p.student_id,addDays(p.from_date,-1),addDays(p.to_date,1)).all()).results
    .filter(r=>{const day=localDate(r.started_at,allowed.timezone);return day>=p.from_date&&day<=p.to_date;})
    .map(({started_at,...r})=>r);
  const progress=(await env.DB.prepare(`SELECT up.*,lu.title,lu.topic_id,v.content_json FROM student_unit_progress up JOIN learning_units lu ON lu.id=up.unit_id
    JOIN learning_unit_versions v ON v.id=(SELECT id FROM learning_unit_versions WHERE unit_id=lu.id ORDER BY version DESC LIMIT 1) WHERE up.student_id=?`).bind(p.student_id).all()).results;
  const graded=rows.filter(r=>r.state==='graded'&&r.score!==null);
  const objectiveProgress=(await env.DB.prepare('SELECT * FROM student_objective_progress WHERE student_id=?').bind(p.student_id).all()).results;
  const artifacts=(await env.DB.prepare(`SELECT ar.id,ar.status,ar.latency_ms FROM ai_artifacts ar JOIN learning_attempts a ON a.id=ar.attempt_id WHERE a.student_id=? AND ar.purpose='tutor'`).bind(p.student_id).all()).results;
  const operations=(await env.DB.prepare('SELECT id,kind,category,created_at FROM learning_operations WHERE student_id=?').bind(p.student_id).all()).results;
  const staticFallbacks=operations.filter(r=>r.kind==='tutor_fallback'&&!artifacts.some(a=>a.id===r.id)).length;
  const reviewQueue=(await env.DB.prepare(`SELECT a.id AS attempt_id,a.task_id,t.title,sub.name AS subject_name,a.score,a.automatic_score,a.review_status,a.score_source,a.attempt_number,a.active_seconds,a.state,a.mastery_status,a.next_review_at,a.graded_at AS completed_at
    FROM learning_attempts a JOIN study_tasks t ON t.id=a.task_id LEFT JOIN subjects sub ON sub.id=t.subject_id
    WHERE a.student_id=? AND a.review_status='pending' ORDER BY a.submitted_at,a.id LIMIT 100`).bind(p.student_id).all()).results;
  return json({summary:{started_attempts:rows.length,submitted_attempts:rows.filter(r=>['submitted','graded'].includes(r.state)).length,graded_attempts:rows.filter(r=>r.state==='graded').length,
    pending_reviews:rows.filter(r=>r.review_status==='pending').length,interaction_seconds:rows.reduce((n,r)=>n+r.active_seconds,0),
    assessment_average:graded.length?graded.reduce((n,r)=>n+r.score,0)/graded.length:null,
    provisional_topics:new Set(progress.filter(r=>r.mastery_status==='provisional').map(r=>r.topic_id)).size,
    confirmed_topics:new Set(progress.filter(r=>r.mastery_status==='confirmed').map(r=>r.topic_id)).size,hints_used:rows.reduce((n,r)=>n+r.hint_count,0)},
    analytics:{scope:'selected_date_range',starts:rows.length,submissions:rows.filter(r=>r.state==='graded').length,abandoned:rows.filter(r=>r.state==='abandoned').length,
      still_open:rows.filter(r=>r.state==='in_progress').length,review_completed:rows.filter(r=>r.review_status==='completed').length,
      hints:rows.reduce((n,r)=>n+r.hint_count,0),interaction_seconds:rows.reduce((n,r)=>n+r.active_seconds,0),
      content_errors:operations.filter(r=>r.kind==='content_error'&&localDate(r.created_at,allowed.timezone)>=p.from_date&&localDate(r.created_at,allowed.timezone)<=p.to_date).length,
      tutor:{scope:'all_time',requests:artifacts.length+staticFallbacks,success:artifacts.filter(r=>r.status==='success').length,fallback:artifacts.filter(r=>r.status==='fallback').length+staticFallbacks,
        average_latency_ms:artifacts.some(r=>r.latency_ms!==null)?Math.round(artifacts.filter(r=>r.latency_ms!==null).reduce((n,r)=>n+r.latency_ms,0)/artifacts.filter(r=>r.latency_ms!==null).length):null}},
    review_queue:reviewQueue,attempts:rows,objectives:progress.flatMap(r=>parse(r.content_json,{}).objectives?.map(o=>{const progress=objectiveProgress.find(p=>p.unit_id===r.unit_id&&p.objective_key===o.key);
      return {...o,unit_id:r.unit_id,unit_title:r.title,mastery:progress?.mastery??null,mastery_status:progress?.mastery_status??'not_assessed',next_review_at:progress?.next_review_at??null};})??[])});
}

async function tutorContext(env,p){
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  if(!contentAccessible(env,p,owned.task,true))return json({error:'learning_content_unavailable'},409);
  if(!['in_progress','graded'].includes(owned.a.state))return json({error:'attempt_state_conflict'},409);
  if(owned.a.state==='in_progress'&&(owned.a.assessment_started_at||owned.a.step==='exit'))return json({unit:publicUnit(owned.task),attempt:await publicAttempt(env,owned.a),question:null,assessment_locked:true,advisory_items:[]});
  let question=null;
  if(p.question_id){
    const row=await env.DB.prepare('SELECT public_json FROM attempt_item_instances WHERE attempt_id=? AND question_id=?').bind(p.attempt_id,p.question_id).first();
    if(!row)return json({error:'question_not_found'},404);
    question=parse(row.public_json);
    if(question.stage==='exit'&&owned.a.state==='in_progress')return json({unit:publicUnit(owned.task),attempt:await publicAttempt(env,owned.a),question:null,assessment_locked:true,advisory_items:[]});
  }
  // Never read grading_json here. Tutor has no answer key during assessments.
  const advisory_items=owned.a.state==='graded'?(await instanceRows(env,owned.a.id))
    .filter(r=>parse(r.public_json,{}).type==='short_answer').map(r=>({question_id:r.question_id,prompt:parse(r.public_json,{}).prompt,
      response:parse(r.response_json),rubric:parse(r.grading_json,{}).rubric})):[];
  return json({unit:publicUnit(owned.task),attempt:await publicAttempt(env,owned.a),question,advisory_items});
}
async function tutorReserve(env,p){
  if(!uuid(p.event_id)||!p.attempt_id||!p.actor_id||!['explain','example','hint','feedback','summarize','practice'].includes(p.action))return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  if(!contentAccessible(env,p,owned.task,true))return json({error:'learning_content_unavailable'},409);
  if(owned.a.state==='in_progress'&&owned.a.assessment_started_at)return json({allowed:false,remaining:0,reason:'assessment_locked'});
  if(!['in_progress','graded'].includes(owned.a.state))return json({error:'attempt_state_conflict'},409);
  const existing=await env.DB.prepare('SELECT * FROM ai_artifacts WHERE id=?').bind(p.event_id).first();
  if(existing){
    if(existing.attempt_id!==p.attempt_id||existing.purpose!=='tutor'||existing.request_action!==p.action||
      (p.input_hash&&existing.input_hash!==p.input_hash))return json({error:'event_id_conflict'},409);
    if(['success','fallback'].includes(existing.status))return json({allowed:true,remaining:0,cached:parse(existing.output_json)});
    if(existing.status==='reserved'&&Date.now()-Date.parse(`${existing.created_at}Z`)>60000){
      const fallback={text:'Trợ giảng đang gián đoạn. Em có thể tiếp tục với nội dung và ví dụ của bài học.',follow_up:[],source:'fallback',reason:'request_expired'};
      await env.DB.prepare("UPDATE ai_artifacts SET status='fallback',output_json=?,error_category='request_expired' WHERE id=? AND status='reserved'").bind(JSON.stringify(fallback),p.event_id).run();
      const cached=await env.DB.prepare('SELECT output_json FROM ai_artifacts WHERE id=?').bind(p.event_id).first();
      return json({allowed:true,remaining:0,cached:parse(cached.output_json)});
    }
    return json({allowed:false,remaining:0,reason:'request_in_progress'});
  }
  const parent=await env.DB.prepare('SELECT parent_id FROM parent_student_links WHERE student_id=? ORDER BY created_at,id LIMIT 1').bind(owned.a.student_id).first();
  if(!parent)return json({allowed:false,remaining:0,reason:'quota_unavailable'});
  const daily=Math.max(0,Math.min(100,Number(env.LEARNING_TUTOR_DAILY_LIMIT??20)));
  const limit=Math.max(0,Math.min(10,Number(p.max_requests??3)));
  const date=localDate(new Date(),owned.task.timezone);
  const reservationToken=crypto.randomUUID();
  // Both attempt and shared parent daily limits are rechecked in the atomic insert.
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO ai_artifacts(id,purpose,version_id,attempt_id,input_hash,request_action,status,reservation_token)
      SELECT ?,'tutor',version_id,id,?,?, 'reserved',? FROM learning_attempts WHERE id=?
      AND (SELECT COUNT(*) FROM ai_artifacts WHERE attempt_id=? AND purpose='tutor')<?
      AND COALESCE((SELECT requests FROM learning_ai_quota WHERE parent_id=? AND quota_date=? AND purpose='tutor'),0)<?
      AND NOT EXISTS(SELECT 1 FROM ai_artifacts WHERE id=?)`).bind(p.event_id,p.input_hash??'pending_context_hash',p.action,reservationToken,p.attempt_id,p.attempt_id,limit,parent.parent_id,date,daily,p.event_id),
    env.DB.prepare(`INSERT INTO learning_ai_quota(parent_id,quota_date,purpose,requests) SELECT ?,?,'tutor',1
      WHERE EXISTS(SELECT 1 FROM ai_artifacts WHERE id=? AND status='reserved' AND reservation_token=?)
      ON CONFLICT(parent_id,quota_date,purpose) DO UPDATE SET requests=requests+1`).bind(parent.parent_id,date,p.event_id,reservationToken),
    env.DB.prepare(`INSERT OR IGNORE INTO tutor_threads(id,attempt_id) SELECT ?,attempt_id FROM ai_artifacts WHERE id=?`).bind(crypto.randomUUID(),p.event_id)
  ]);
  const artifact=await env.DB.prepare('SELECT id,reservation_token FROM ai_artifacts WHERE id=?').bind(p.event_id).first();
  const used=await env.DB.prepare("SELECT COUNT(*) AS count FROM ai_artifacts WHERE attempt_id=? AND purpose='tutor'").bind(p.attempt_id).first();
  const allowed=artifact?.reservation_token===reservationToken;
  return json({allowed,remaining:Math.max(0,limit-used.count),reason:allowed?null:artifact?'request_in_progress':'quota_exhausted'});
}
async function tutorSave(env,p){
  if(!uuid(p.event_id)||!p.output||typeof p.output.text!=='string'||p.output.text.length>4000||!['gemini','fallback'].includes(p.output.source))return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  const artifact=await env.DB.prepare("SELECT * FROM ai_artifacts WHERE id=? AND attempt_id=? AND purpose='tutor'").bind(p.event_id,p.attempt_id).first();
  if(!artifact)return json({error:'reservation_not_found'},409);
  if(artifact.request_action!==p.action&&artifact.status==='reserved')return json({error:'event_id_conflict'},409);
  if(artifact.status!=='reserved')return json({output:parse(artifact.output_json),idempotent:true});
  const status=p.output.source==='gemini'?'success':'fallback';
  await env.DB.batch([
    env.DB.prepare(`UPDATE ai_artifacts SET status=?,model=?,prompt_version=?,input_hash=?,output_hash=?,output_json=?,latency_ms=?,error_category=?
      WHERE id=? AND attempt_id=? AND status='reserved'`).bind(status,p.model??null,p.prompt_version??null,p.input_hash??artifact.input_hash,p.output_hash??null,JSON.stringify(p.output),p.latency_ms??null,p.output.reason??null,p.event_id,p.attempt_id),
    env.DB.prepare(`INSERT OR IGNORE INTO tutor_messages(id,thread_id,artifact_id,role,text,safety_status)
      SELECT ?,thread.id,artifact.id,'assistant',?,? FROM tutor_threads thread JOIN ai_artifacts artifact ON artifact.attempt_id=thread.attempt_id
      WHERE artifact.id=? AND artifact.status=?`).bind(crypto.randomUUID(),p.output.text,status==='fallback'?'fallback':'allowed',p.event_id,status)
  ]);
  const stored=await env.DB.prepare('SELECT output_json FROM ai_artifacts WHERE id=?').bind(p.event_id).first();
  return json({output:parse(stored.output_json),idempotent:false});
}

async function tutorFallbackAudit(env,p){
  if(!uuid(p.event_id)||!['disabled','misconfigured','degraded','assessment_locked','quota_exhausted','quota_unavailable','request_in_progress'].includes(p.category))return json({error:'invalid_input'},400);
  const owned=await attemptOwner(env,p,true);if(!owned)return json({error:'not_found'},404);
  await env.DB.prepare(`INSERT OR IGNORE INTO learning_operations(id,student_id,attempt_id,kind,category) VALUES(?,?,?,'tutor_fallback',?)`)
    .bind(p.event_id,owned.a.student_id,owned.a.id,p.category).run();
  return json({recorded:true});
}

export async function handleLearningCommand(request,env,path){
  if(request.method!=='POST'||!path.startsWith('/internal/learning/'))return null;
  const p=await input(request);if(!p||typeof p!=='object')return json({error:'invalid_input'},400);
  const commands={'session':session,'start':start,'attempt':readAttempt,'checkpoint':checkpoint,'response':response,'hint':hint,'submit':submit,
    'heartbeat':heartbeat,'review':review,'review-details':reviewDetails,
    'abandon':abandonLearningAttempt,
    'result':(e,p)=>readAttempt(e,p,true),'report':report,'catalog':learningCatalog,'content-publish':publishLearningContent,'content-retire':retireLearningContent,
    'tutor-context':tutorContext,'tutor-reserve':tutorReserve,'tutor-save':tutorSave,'tutor-fallback-audit':tutorFallbackAudit};
  const command=commands[path.split('/').at(-1)];return command?command(env,p):json({error:'not_found'},404);
}
