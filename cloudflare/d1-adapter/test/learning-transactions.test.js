import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { handle } from '../src/index.js';
import { scoreQuestion } from '../src/learning-scoring.js';
import { learningContentHash } from '../src/learning-content.js';
import { command,database,family } from './helpers/d1.js';

async function call(env,action,p){const response=await handle(command(`/internal/learning/${action}`,p,env),env);return {status:response.status,body:await response.json()};}
function pack(ids,status='published',policy='assessment_required'){
  const unitId=randomUUID(),versionId=randomUUID();
  return {unit:{id:unitId,topic_id:ids.topic,code:unitId,title:'Learning Test',estimated_minutes:30,difficulty:2,completion_policy:policy},
    version:{id:versionId,version:1,content_hash:randomUUID(),status,origin:'human',schema_version:'learning-v1',
      objectives:[{key:'addition',text:'Add numbers'}],blocks:[{id:'core',type:'explanation',title:'Core',body:'Two plus three is five.'}],
      source_manifest:[{title:'Synthetic test content',kind:'test_fixture'}]},
    questions:[{id:randomUUID(),type:'numeric',stage:'practice',objective_key:'addition',prompt:'Two plus three?',options:[],weight:1,required:true,
      answer_key:{answer:5,explanation:'Add both amounts.',hints:['Count from two.','Add three more.']}},
      {id:randomUUID(),type:policy==='activity_evidence'?'short_answer':'numeric',stage:'exit',objective_key:'addition',prompt:'Three plus four?',options:[],weight:1,required:true,
        answer_key:policy==='activity_evidence'?{rubric:[{criterion:'Describe participation'}],explanation:'Reflection recorded.'}:{answer:7,explanation:'Three plus four equals seven.'}}]};
}
async function setup(t,status='published',policy='assessment_required',configure=()=>{}){
  const fixture=database();t.after(fixture.close);const {sqlite,env}=fixture;const ids=family(sqlite);const content=pack(ids,status,policy);
  configure(content);
  content.version.content_hash=await learningContentHash(content);
  if(status==='published')content.version.review={reviewer:'Synthetic test reviewer',decision:'approved',content_hash:content.version.content_hash,checklist:{test:true}};
  const response=await call(env,'content-publish',content);assert.equal(response.status,201,JSON.stringify(response.body));
  sqlite.prepare('UPDATE study_tasks SET learning_unit_id=?,learning_unit_version_id=?,completion_policy=?,content_snapshot_hash=? WHERE id=?')
    .run(content.unit.id,content.version.id,policy,content.version.content_hash,ids.task);
  const params={actor_id:ids.studentUser,task_id:ids.task,content_preview:status==='draft'};
  return {...fixture,ids,content,params};
}
async function ready(env,params,content,answer=7){
  const started=await call(env,'start',{...params,event_id:randomUUID(),retry:true});assert.ok([200,201].includes(started.status),JSON.stringify(started.body));
  const p={actor_id:params.actor_id,attempt_id:started.body.attempt.id};
  for(const q of content.questions){const r=await call(env,'response',{...p,event_id:randomUUID(),question_id:q.id,response:q.type==='short_answer'?(typeof answer==='string'?answer:'I combined both groups.'):q.stage==='exit'?answer:5});assert.equal(r.status,200,JSON.stringify(r.body));}
  const checkpoint=await call(env,'checkpoint',{...p,event_id:randomUUID(),step:'reflection',completed_blocks:['core'],drafts:{}});
  assert.equal(checkpoint.status,200,JSON.stringify(checkpoint.body));return p;
}
function barrier(db,match,count=2){let n=0,release;const gate=new Promise(resolve=>release=resolve);db.beforeFirst=async sql=>{if(!match(sql))return;if(++n===count)release();await gate;};}

test('published content requires hash-matched review; draft preview stays explicit',async t=>{
  const {sqlite,env,ids,content,params}=await setup(t,'draft');
  assert.equal((await call(env,'session',{...params,content_preview:false})).status,409);
  env.ENVIRONMENT='production';assert.equal((await call(env,'session',params)).status,409);env.ENVIRONMENT='development';
  const session=await call(env,'session',params);assert.equal(session.status,200);assert.equal(session.body.unit.status,'preview');
  assert.equal(JSON.stringify(session.body).includes('answer_key'),false);assert.equal(JSON.stringify(session.body).includes('answer_json'),false);
  const another=pack(ids);assert.equal((await call(env,'content-publish',another)).body.error,'content_review_required');
  another.version.review={reviewer:'Test',decision:'approved',content_hash:'wrong'};assert.equal((await call(env,'content-publish',another)).status,409);
  assert.equal(sqlite.prepare('SELECT status FROM learning_unit_versions WHERE id=?').get(content.version.id).status,'draft');
});

test('published and attempted preview versions cannot be rewritten',async t=>{
  const {sqlite,env,content,params}=await setup(t);
  assert.throws(()=>sqlite.prepare('UPDATE learning_unit_versions SET content_json=? WHERE id=?').run('{}',content.version.id),/immutable_learning_content/);
  assert.throws(()=>sqlite.prepare('UPDATE question_answer_keys SET answer_json=? WHERE question_id=?').run('{"answer":9}',content.questions[0].id),/immutable_learning_content/);
  assert.equal((await call(env,'content-publish',content)).body.idempotent,true);
  assert.ok((await call(env,'start',{...params,event_id:randomUUID()})).body.attempt);
});

test('parents can read content and results but only the linked child can create or mutate attempts',async t=>{
  const {env,ids,params}=await setup(t);
  assert.equal((await call(env,'session',{...params,actor_id:ids.parentUser})).status,200);
  assert.equal((await call(env,'start',{...params,actor_id:ids.parentUser,event_id:randomUUID()})).status,404);
  assert.equal((await call(env,'session',{...params,actor_id:randomUUID()})).status,404);
  const started=await call(env,'start',{...params,event_id:randomUUID()});
  assert.equal((await call(env,'checkpoint',{actor_id:ids.parentUser,attempt_id:started.body.attempt.id,event_id:randomUUID(),step:'lesson',completed_blocks:[]})).status,404);
});

test('concurrent starts share one fixed randomized question instance and one active attempt',async t=>{
  const {sqlite,db,env,params}=await setup(t);
  barrier(db,sql=>sql==='SELECT * FROM learning_activity_events WHERE id=?');
  const payload={...params,event_id:randomUUID()};
  const starts=await Promise.all([call(env,'start',payload),call(env,'start',payload)]);
  assert.deepEqual(starts.map(r=>r.status).sort(),[200,201]);
  assert.equal(starts[0].body.attempt.id,starts[1].body.attempt.id);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM learning_attempts').get().count,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM attempt_item_instances').get().count,2);
  const session=await call(env,'session',params),resume=await call(env,'attempt',{actor_id:params.actor_id,attempt_id:starts[0].body.attempt.id});
  assert.deepEqual(session.body.questions,resume.body.questions);
});

test('response revision checks and event fingerprints prevent lost autosaves',async t=>{
  const {sqlite,db,env,params,content}=await setup(t);const s=await call(env,'start',{...params,event_id:randomUUID()});
  const p={actor_id:params.actor_id,attempt_id:s.body.attempt.id,question_id:content.questions[0].id,revision:0,event_id:randomUUID(),response:'5'};
  barrier(db,sql=>sql==='SELECT * FROM learning_activity_events WHERE id=?');
  const writes=await Promise.all([call(env,'response',p),call(env,'response',{...p,event_id:randomUUID(),response:'6'})]);
  assert.deepEqual(writes.map(r=>r.status).sort(),[200,409]);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM learning_responses').get().count,1);
  db.beforeFirst=null;
  const winner=writes[0].status===200?p:{...p,response:'6'};
  if(writes[0].status===200){assert.equal((await call(env,'response',winner)).body.idempotent,true);assert.equal((await call(env,'response',{...winner,response:'9'})).body.error,'event_id_conflict');}
});

test('exit ticket cannot request hints; static practice hint retries preserve the original level',async t=>{
  const {env,params,content}=await setup(t);const s=await call(env,'start',{...params,event_id:randomUUID()});
  const p={actor_id:params.actor_id,attempt_id:s.body.attempt.id,question_id:content.questions[0].id,event_id:randomUUID()};
  assert.equal((await call(env,'hint',{...p,question_id:content.questions[1].id})).body.error,'assessment_hint_unavailable');
  assert.equal((await call(env,'hint',p)).body.text,'Count from two.');
  assert.equal((await call(env,'hint',{...p,event_id:randomUUID()})).body.text,'Add three more.');
  assert.equal((await call(env,'hint',p)).body.text,'Count from two.');
});

test('mandatory content and responses block submission and legacy completion cannot bypass evidence',async t=>{
  const {env,ids,params}=await setup(t);const s=await call(env,'start',{...params,event_id:randomUUID()});
  const submitted=await call(env,'submit',{actor_id:params.actor_id,attempt_id:s.body.attempt.id,event_id:randomUUID()});
  assert.equal(submitted.body.error,'required_responses_missing');
  const bypass=await handle(command('/internal/tasks/complete',{actor_id:ids.studentUser,task_id:ids.task,event_id:randomUUID(),completed_at:new Date().toISOString(),actual_minutes:0,difficulty_rating:3,confidence_rating:5},env),env);
  assert.equal(bypass.status,409);assert.equal((await bypass.json()).error,'session_evidence_required');
  const skip=await handle(command('/internal/tasks/skip',{actor_id:ids.studentUser,task_id:ids.task,event_id:randomUUID(),event_at:new Date().toISOString()},env),env);assert.equal(skip.status,200);
});

test('concurrent submit retries grade once, append one evidence per objective and finish the task atomically',async t=>{
  const {sqlite,db,env,ids,params,content}=await setup(t);const p=await ready(env,params,content);
  barrier(db,sql=>sql==='SELECT * FROM learning_activity_events WHERE id=?');
  const payload={...p,event_id:randomUUID(),confidence_rating:5,difficulty_rating:3};
  const submissions=await Promise.all([call(env,'submit',payload),call(env,'submit',payload)]);
  assert.deepEqual(submissions.map(r=>r.status),[200,200]);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM mastery_events').get().count,1);
  assert.equal(sqlite.prepare('SELECT attempts_count FROM student_unit_progress').get().attempts_count,1);
  assert.equal(sqlite.prepare('SELECT status FROM study_tasks WHERE id=?').get(ids.task).status,'completed');
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM task_histories WHERE status='completed'").get().count,1);
  db.beforeFirst=null;
  const result=await call(env,'result',p);assert.equal(result.body.score,100);assert.equal(result.body.mastery_status,'provisional');assert.equal(result.body.questions[1].explanation,'Three plus four equals seven.');
  assert.equal(result.body.questions[1].type,'numeric');assert.equal(JSON.stringify(result.body).includes('answer_json'),false);
  assert.equal((await call(env,'response',{...p,event_id:randomUUID(),question_id:content.questions[1].id,response:'0'})).status,409);
  const catalog=await call(env,'catalog',{actor_id:ids.parentUser,student_id:ids.student});assert.equal(catalog.body.units[0].objective_scores[0].score,100);
  const report=await call(env,'report',{actor_id:ids.parentUser,student_id:ids.student,from_date:'2000-01-01',to_date:'2099-12-31'});
  assert.equal(report.body.summary.graded_attempts,1);assert.equal(report.body.objectives[0].mastery,100);
});

test('a scoring transaction failure leaves the attempt editable and records no completion or mastery',async t=>{
  const {sqlite,env,ids,params,content}=await setup(t);const p=await ready(env,params,content);
  sqlite.exec("CREATE TRIGGER fail_evidence BEFORE INSERT ON mastery_events BEGIN SELECT RAISE(ABORT,'synthetic_failure'); END;");
  assert.equal((await call(env,'submit',{...p,event_id:randomUUID()})).status,503);
  assert.equal(sqlite.prepare('SELECT state FROM learning_attempts').get().state,'in_progress');
  assert.equal(sqlite.prepare('SELECT status FROM study_tasks WHERE id=?').get(ids.task).status,'in_progress');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM student_unit_progress').get().count,0);
});

test('repeating an easy session today cannot farm mastery; failed delayed reviews never confirm understanding',async t=>{
  const {sqlite,env,params,content}=await setup(t);let p=await ready(env,params,content,0);
  await call(env,'submit',{...p,event_id:randomUUID(),confidence_rating:5});const initial=sqlite.prepare('SELECT mastery FROM student_unit_progress').get().mastery;
  p=await ready(env,params,content,7);await call(env,'submit',{...p,event_id:randomUUID(),confidence_rating:5});
  assert.equal(sqlite.prepare('SELECT mastery FROM student_unit_progress').get().mastery,initial);
  sqlite.prepare("UPDATE student_unit_progress SET last_studied_at='2020-01-01T00:00:00Z',next_review_at='2020-01-02'").run();
  p=await ready(env,params,content,0);await call(env,'submit',{...p,event_id:randomUUID()});
  assert.equal(sqlite.prepare('SELECT mastery_status FROM student_unit_progress').get().mastery_status,'provisional');
  sqlite.prepare("UPDATE student_unit_progress SET last_studied_at='2020-01-01T00:00:00Z',next_review_at='2020-01-02'").run();
  p=await ready(env,params,content,7);await call(env,'submit',{...p,event_id:randomUUID(),confidence_rating:5});
  assert.equal(sqlite.prepare('SELECT mastery_status FROM student_unit_progress').get().mastery_status,'confirmed');
});

test('activity evidence records participation without an assessment score or academic mastery',async t=>{
  const {sqlite,env,params,content}=await setup(t,'published','activity_evidence');const p=await ready(env,params,content,'I completed the activity and reflected.');
  const submitted=await call(env,'submit',{...p,event_id:randomUUID()});assert.equal(submitted.status,200);
  assert.equal(submitted.body.attempt.score,null);assert.equal(submitted.body.attempt.mastery_status,'not_assessed');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM mastery_events').get().count,0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM student_unit_progress').get().count,0);
});

test('Tutor reservations enforce attempt and family limits atomically and cache a completed output',async t=>{
  const {sqlite,db,env,params}=await setup(t);const s=await call(env,'start',{...params,event_id:randomUUID()});
  const p={actor_id:params.actor_id,attempt_id:s.body.attempt.id,event_id:randomUUID(),action:'explain',max_requests:1};
  barrier(db,sql=>sql==='SELECT * FROM ai_artifacts WHERE id=?');
  const reserved=await Promise.all([call(env,'tutor-reserve',p),call(env,'tutor-reserve',p)]);
  assert.equal(reserved.filter(r=>r.body.allowed).length,1);
  assert.equal(sqlite.prepare('SELECT requests FROM learning_ai_quota').get().requests,1);db.beforeFirst=null;
  assert.equal((await call(env,'tutor-reserve',{...p,event_id:randomUUID()})).body.reason,'quota_exhausted');
  const output={source:'fallback',text:'Read the example.',follow_up:[]};
  assert.equal((await call(env,'tutor-save',{...p,output,input_hash:'actual-context-hash',output_hash:'output-hash'})).status,200);
  assert.equal(sqlite.prepare('SELECT input_hash FROM ai_artifacts').get().input_hash,'actual-context-hash');
  assert.deepEqual((await call(env,'tutor-reserve',p)).body.cached,output);
  const context=await call(env,'tutor-context',{...p,question_id:undefined});assert.equal(JSON.stringify(context.body).includes('grading_json'),false);
  await call(env,'checkpoint',{actor_id:p.actor_id,attempt_id:p.attempt_id,event_id:randomUUID(),step:'exit',completed_blocks:['core']});
  assert.equal((await call(env,'tutor-context',p)).body.assessment_locked,true);
  await call(env,'checkpoint',{actor_id:p.actor_id,attempt_id:p.attempt_id,event_id:randomUUID(),step:'lesson',completed_blocks:['core']});
  assert.equal((await call(env,'tutor-context',p)).body.assessment_locked,true);
});

test('deterministic scorer handles supported normalized answer types and leaves rubric answers ungraded',()=>{
  for(const [type,key,response] of [
    ['single_choice',{answer:'b'},'b'],['multi_choice',{answer:['b','a']},['a','b']],
    ['short_fill',{accepted_answers:['Hello WORLD']},'  hello   world '],['numeric',{answer:1.5,tolerance:0.01},'1,5'],
    ['ordering',{answer:['a','b']},['a','b']],['matching',{answer:{a:'1',b:'2'}},{b:'2',a:'1'}]
  ])assert.equal(scoreQuestion({type,objective_key:'test'},key,response).score,100,type);
  assert.equal(scoreQuestion({type:'numeric'},{answer:0},'').score,0);
  assert.equal(scoreQuestion({type:'short_answer'},{rubric:[]},'anything').score,null);
});

test('legacy confidence events cannot overwrite mastery derived from assessments',async t=>{
  const {sqlite,env,ids,params,content}=await setup(t);const p=await ready(env,params,content,0);await call(env,'submit',{...p,event_id:randomUUID()});
  const before=sqlite.prepare('SELECT mastery,evidence_count,sessions_count,algorithm_version FROM student_topic_progress').get();
  const legacy=randomUUID();
  sqlite.prepare(`INSERT INTO study_tasks(id,study_plan_id,title,subject_id,curriculum_topic_id,scheduled_start,scheduled_end,estimated_minutes)
    VALUES(?,?,'Legacy',?,?,'2030-01-07T20:00:00+07:00','2030-01-07T20:30:00+07:00',30)`).run(legacy,ids.plan,ids.subject,ids.topic);
  const response=await handle(command('/internal/tasks/complete',{actor_id:ids.studentUser,task_id:legacy,event_id:randomUUID(),completed_at:new Date().toISOString(),actual_minutes:30,difficulty_rating:1,confidence_rating:5},env),env);
  assert.equal(response.status,200);
  assert.deepEqual(sqlite.prepare('SELECT mastery,evidence_count,sessions_count,algorithm_version FROM student_topic_progress').get(),before);
});

test('moving an interactive task rechecks subject density and minimum rest at the Worker',async t=>{
  const {sqlite,env,ids}=await setup(t);
  const fixed=randomUUID();
  sqlite.prepare(`INSERT INTO study_tasks(id,study_plan_id,title,subject_id,curriculum_topic_id,scheduled_start,scheduled_end,estimated_minutes)
    VALUES(?,?,'Fixed',?,?,'2030-01-08T19:00:00+07:00','2030-01-08T19:30:00+07:00',30)`).run(fixed,ids.plan,ids.subject,ids.topic);
  const request=async(start,end)=>{const revision=sqlite.prepare('SELECT planner_revision FROM students WHERE id=?').get(ids.student).planner_revision;
    const response=await handle(command('/internal/tasks/reschedule',{task_id:ids.task,actor_id:ids.parentUser,event_id:randomUUID(),input_revision:revision,scheduled_start:start,scheduled_end:end},env),env);
    return {status:response.status,body:await response.json()};};
  assert.equal((await request('2030-01-08T20:00:00+07:00','2030-01-08T20:30:00+07:00')).body.error,'daily_subject_limit');
  const other=sqlite.prepare('SELECT id FROM subjects WHERE grade=6 AND id!=? LIMIT 1').get(ids.subject).id;
  sqlite.prepare('UPDATE study_tasks SET subject_id=? WHERE id=?').run(other,fixed);
  assert.equal((await request('2030-01-08T19:35:00+07:00','2030-01-08T20:05:00+07:00')).body.error,'minimum_break_required');
  assert.equal((await request('2030-01-08T19:40:00+07:00','2030-01-08T20:10:00+07:00')).status,200);
});

test('local day report correctly includes an evening UTC event after midnight in the student timezone',async t=>{
  const {sqlite,env,ids,params}=await setup(t);const attempt=await call(env,'start',{...params,event_id:randomUUID()});
  sqlite.prepare("UPDATE learning_attempts SET started_at='2026-10-05T18:00:00Z' WHERE id=?").run(attempt.body.attempt.id);
  const report=await call(env,'report',{actor_id:ids.parentUser,student_id:ids.student,from_date:'2026-10-06',to_date:'2026-10-06'});
  assert.equal(report.body.summary.started_attempts,1);
});

test('approval promotes an exact draft hash and retirement hides it from new plans while preserving an existing attempt',async t=>{
  const {env,params,ids,content}=await setup(t,'draft');
  const start=await call(env,'start',{...params,event_id:randomUUID()});
  content.version.status='published';content.version.review={reviewer:'Synthetic content reviewer',decision:'approved',content_hash:content.version.content_hash,checklist:{test:true}};
  const approved=await call(env,'content-publish',content);assert.equal(approved.status,200);assert.equal(approved.body.status,'published');
  const tampered=structuredClone(content);tampered.questions[0].answer_key.answer=99;
  assert.equal((await call(env,'content-publish',tampered)).body.error,'content_hash_mismatch');
  const retired=await call(env,'content-retire',{version_id:content.version.id,reviewer:'Synthetic content reviewer',reason:'Synthetic retirement test'});
  assert.equal(retired.body.status,'retired');
  const catalog=await call(env,'catalog',{actor_id:ids.parentUser,student_id:ids.student,content_preview:true});assert.deepEqual(catalog.body.units,[]);
  assert.equal((await call(env,'attempt',{actor_id:params.actor_id,attempt_id:start.body.attempt.id})).status,200);
});

test('a mixed rubric assessment stays provisional review and never writes deterministic mastery',async t=>{
  const fixture=database();t.after(fixture.close);const {sqlite,env}=fixture;const ids=family(sqlite);const content=pack(ids,'draft');
  content.questions.push({id:randomUUID(),type:'short_answer',stage:'exit',objective_key:'addition',prompt:'Explain how you combined the numbers.',options:[],weight:1,required:true,
    answer_key:{rubric:[{key:'reasoning',text:'Describe the addition step',max_score:1}],explanation:'Use your own explanation.'}});
  content.version.content_hash=await learningContentHash(content);assert.equal((await call(env,'content-publish',content)).status,201);
  sqlite.prepare('UPDATE study_tasks SET learning_unit_id=?,learning_unit_version_id=?,completion_policy=?,content_snapshot_hash=? WHERE id=?')
    .run(content.unit.id,content.version.id,'assessment_required',content.version.content_hash,ids.task);
  const params={actor_id:ids.studentUser,task_id:ids.task,content_preview:true};const started=await call(env,'start',{...params,event_id:randomUUID()});
  const p={actor_id:params.actor_id,attempt_id:started.body.attempt.id,content_preview:true};
  for(const q of content.questions)await call(env,'response',{...p,event_id:randomUUID(),question_id:q.id,response:q.type==='short_answer'?'I combined the two groups.':q.stage==='exit'?7:5});
  await call(env,'checkpoint',{...p,event_id:randomUUID(),step:'reflection',completed_blocks:['core']});
  const submitted=await call(env,'submit',{...p,event_id:randomUUID()});assert.equal(submitted.body.attempt.score,null);assert.equal(submitted.body.attempt.automatic_score,100);assert.equal(submitted.body.attempt.mastery_status,'needs_review');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM mastery_events').get().count,0);
  const oldObjectiveJson=JSON.stringify([{key:'sum',score:100}]);
  sqlite.prepare('UPDATE learning_attempts SET objective_scores_json=? WHERE id=?').run(oldObjectiveJson,p.attempt_id);
  const legacyPending=await call(env,'result',p);
  assert.deepEqual(legacyPending.body.objective_scores,[{key:'sum',score:null,automatic_score:100}]);
  assert.deepEqual((await call(env,'session',params)).body.attempt.objective_scores,legacyPending.body.objective_scores);
  assert.equal(sqlite.prepare('SELECT objective_scores_json FROM learning_attempts WHERE id=?').get(p.attempt_id).objective_scores_json,oldObjectiveJson);
  const advisory=await call(env,'tutor-context',p);assert.equal(advisory.body.advisory_items.length,1);assert.ok(advisory.body.advisory_items[0].rubric);
  const parent={...p,actor_id:ids.parentUser};
  const details=await call(env,'review-details',parent);assert.equal(details.status,200);
  assert.equal((await call(env,'review-details',p)).status,404);
  assert.equal((await call(env,'review-details',{...parent,actor_id:randomUUID()})).status,404);
  const review={...parent,event_id:randomUUID(),version_id:content.version.id,revision:0,decision:'completed',note:'Explained both groups.',
    criteria:[{question_id:content.questions[2].id,key:'reasoning',score:1}]};
  assert.equal((await call(env,'review',{...review,actor_id:ids.studentUser})).status,404);
  assert.equal((await call(env,'review',{...review,criteria:[{...review.criteria[0],score:2}]})).status,422);
  const reviewed=await call(env,'review',review);assert.equal(reviewed.status,200,JSON.stringify(reviewed.body));assert.equal(reviewed.body.attempt.score,100);
  assert.equal(reviewed.body.attempt.review_status,'completed');assert.equal(reviewed.body.attempt.score_source,'parent-rubric-v1');
  assert.equal((await call(env,'review',review)).body.idempotent,true);
  assert.equal((await call(env,'review',{...review,note:'Different payload'})).body.error,'event_id_conflict');
  assert.equal((await call(env,'review',{...review,event_id:randomUUID()})).body.error,'review_state_conflict');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM mastery_events').get().count,1);
  assert.equal(sqlite.prepare('SELECT source FROM mastery_events').get().source,'parent-rubric-v1');
  assert.equal(sqlite.prepare('SELECT mastery_status FROM student_unit_progress').get().mastery_status,'provisional');
  assert.throws(()=>sqlite.prepare("UPDATE learning_attempt_reviews SET note='tampered'").run(),/append_only_attempt_review/);
});

test('heartbeat timing is bounded, idempotent, independent of answer revisions and excludes idle gaps',async t=>{
  const {sqlite,env,params}=await setup(t);const start=await call(env,'start',{...params,event_id:randomUUID()});
  const p={actor_id:params.actor_id,attempt_id:start.body.attempt.id,client_id:randomUUID(),active:true,elapsed_seconds:0,event_id:randomUUID()};
  assert.equal((await call(env,'heartbeat',p)).status,200);
  let seconds=0;
  // Simulate an active reader for 30 minutes, with server-bounded 30 second pulses.
  for(let i=0;i<60;i++){
    sqlite.prepare('UPDATE learning_attempts SET timing_last_seen_at=? WHERE id=?').run(new Date(Date.now()-30000).toISOString(),p.attempt_id);
    const pulse={...p,event_id:randomUUID(),elapsed_seconds:30};
    const result=await call(env,'heartbeat',pulse);assert.equal(result.status,200);seconds+=30;assert.equal(result.body.active_seconds,seconds);
    assert.equal((await call(env,'heartbeat',pulse)).body.idempotent,true);
  }
  assert.equal(sqlite.prepare('SELECT revision FROM learning_attempts').get().revision,0);
  assert.equal((await call(env,'heartbeat',{...p,event_id:randomUUID(),client_id:randomUUID()})).body.error,'attempt_timing_lease_conflict');
  sqlite.prepare('UPDATE learning_attempts SET timing_last_seen_at=? WHERE id=?').run(new Date(Date.now()-1800000).toISOString(),p.attempt_id);
  assert.equal((await call(env,'heartbeat',{...p,event_id:randomUUID(),elapsed_seconds:35,active:false})).body.active_seconds,1800);
  assert.equal((await call(env,'heartbeat',{...p,event_id:randomUUID(),elapsed_seconds:35,active:false})).body.active_seconds,1800);
});

test('a short retry never overwrites original completed task minutes or history',async t=>{
  const {sqlite,env,ids,params,content}=await setup(t);const original=await ready(env,params,content);
  sqlite.prepare('UPDATE learning_attempts SET active_seconds=1800 WHERE id=?').run(original.attempt_id);
  await call(env,'submit',{...original,event_id:randomUUID()});
  const retry=await ready(env,params,content);sqlite.prepare('UPDATE learning_attempts SET active_seconds=60 WHERE id=?').run(retry.attempt_id);
  const payload={...retry,event_id:randomUUID()};await call(env,'submit',payload);await call(env,'submit',payload);
  assert.equal(sqlite.prepare('SELECT actual_minutes FROM study_tasks WHERE id=?').get(ids.task).actual_minutes,30);
  assert.equal(sqlite.prepare("SELECT actual_minutes FROM task_histories WHERE status='completed'").get().actual_minutes,30);
  assert.deepEqual(sqlite.prepare('SELECT active_seconds FROM learning_attempts ORDER BY attempt_number').all().map(r=>r.active_seconds),[1800,60]);
});

const withRubric=content=>content.questions.push({id:randomUUID(),type:'short_answer',stage:'exit',objective_key:'addition',prompt:'Explain the addition.',options:[],weight:1,required:true,
  answer_key:{rubric:[{key:'reasoning',text:'Describe both groups',max_score:2}],explanation:'Combine the groups.'}});

test('simultaneous parent reviews have one winner; an evidence failure rolls the review back',async t=>{
  const {sqlite,db,env,ids,params,content}=await setup(t,'published','assessment_required',withRubric);
  const p=await ready(env,params,content);await call(env,'submit',{...p,event_id:randomUUID()});
  const payload={...p,actor_id:ids.parentUser,event_id:randomUUID(),version_id:content.version.id,revision:0,decision:'completed',note:'Both groups explained.',criteria:[{question_id:content.questions[2].id,key:'reasoning',score:2}]};
  sqlite.exec("CREATE TRIGGER fail_parent_evidence BEFORE INSERT ON mastery_events BEGIN SELECT RAISE(ABORT,'synthetic_failure'); END;");
  assert.equal((await call(env,'review',payload)).status,503);
  assert.equal(sqlite.prepare('SELECT review_status FROM learning_attempts').get().review_status,'pending');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM learning_attempt_reviews').get().n,0);
  sqlite.exec('DROP TRIGGER fail_parent_evidence');
  barrier(db,sql=>sql==='SELECT * FROM learning_attempt_reviews WHERE id=?');
  const results=await Promise.all([call(env,'review',payload),call(env,'review',{...payload,event_id:randomUUID()})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);db.beforeFirst=null;
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM mastery_events').get().n,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM learning_attempt_reviews').get().n,1);
  const report=await call(env,'report',{actor_id:ids.parentUser,student_id:ids.student,from_date:'2000-01-01',to_date:'2099-12-31'});
  assert.equal(report.body.analytics.review_completed,1);assert.equal(report.body.review_queue.length,0);
});

test('requesting revision retains answers and creates no mastery; the child starts a new immutable attempt',async t=>{
  const {sqlite,env,ids,params,content}=await setup(t,'published','assessment_required',withRubric);
  const p=await ready(env,params,content);await call(env,'submit',{...p,event_id:randomUUID()});
  const old=sqlite.prepare('SELECT response_json FROM learning_responses WHERE attempt_id=? ORDER BY question_id').all(p.attempt_id);
  const payload={...p,actor_id:ids.parentUser,event_id:randomUUID(),version_id:content.version.id,revision:0,decision:'revision_requested',note:'Explain how the groups combine.',criteria:[]};
  assert.equal((await call(env,'review',{...payload,note:''})).status,422);
  assert.equal((await call(env,'review',payload)).status,200);assert.equal((await call(env,'review',payload)).body.idempotent,true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM mastery_events').get().n,0);
  const result=await call(env,'result',p);assert.equal(result.body.score,null);assert.equal(result.body.reviews[0].note,payload.note);
  const retry=await call(env,'start',{...params,retry:true,event_id:randomUUID()});assert.notEqual(retry.body.attempt.id,p.attempt_id);
  assert.deepEqual(sqlite.prepare('SELECT response_json FROM learning_responses WHERE attempt_id=? ORDER BY question_id').all(p.attempt_id),old);
});

test('approved variants avoid recent repeats, rotate when exhausted and remain pinned on resume',async t=>{
  const {sqlite,env,params,content}=await setup(t,'published','assessment_required',content=>{
    content.questions[1].template={variants:[[7,'3 + 4'],[9,'4 + 5'],[11,'5 + 6']].map(([answer,expression])=>({presentation:{prompt:`Calculate ${expression}.`,options:[]},answer_key:{answer,explanation:`The sum is ${answer}.`}}))};
  });
  const variants=[];
  for(let i=0;i<4;i++){
    const started=await call(env,'start',{...params,retry:true,event_id:randomUUID()});const p={actor_id:params.actor_id,attempt_id:started.body.attempt.id};
    const first=await call(env,'attempt',p),resumed=await call(env,'session',params);assert.deepEqual(first.body.questions,resumed.body.questions);
    const exit=first.body.questions.find(q=>q.stage==='exit');variants.push(exit.variant_id);
    assert.equal(JSON.stringify(first.body).includes('answer_key'),false);
    for(const q of first.body.questions){const row=sqlite.prepare('SELECT grading_json FROM attempt_item_instances WHERE attempt_id=? AND question_id=?').get(p.attempt_id,q.id);const answer=JSON.parse(row.grading_json).answer;
      await call(env,'response',{...p,event_id:randomUUID(),question_id:q.id,response:answer});}
    await call(env,'checkpoint',{...p,event_id:randomUUID(),step:'reflection',completed_blocks:['core']});
    assert.equal((await call(env,'submit',{...p,event_id:randomUUID()})).body.attempt.score,100);
  }
  assert.equal(new Set(variants.slice(0,3)).size,3);assert.equal(variants[3],variants[0]);
});

test('skipping an active interactive session abandons it atomically and grants no mastery',async t=>{
  const {sqlite,env,ids,params}=await setup(t);const started=await call(env,'start',{...params,event_id:randomUUID()});
  const payload={actor_id:ids.studentUser,task_id:ids.task,event_id:randomUUID(),event_at:new Date().toISOString(),feedback_note:'Em muốn học lại vào dịp khác.'};
  for(let i=0;i<2;i++){
    const response=await handle(command('/internal/tasks/skip',payload,env),env);assert.equal(response.status,200);assert.equal((await response.json()).status,'skipped');
  }
  assert.equal(sqlite.prepare('SELECT state FROM learning_attempts WHERE id=?').get(started.body.attempt.id).state,'abandoned');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM mastery_events').get().count,0);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM task_histories WHERE status='skipped'").get().count,1);
  assert.equal((await call(env,'submit',{actor_id:ids.studentUser,attempt_id:started.body.attempt.id,event_id:randomUUID()})).status,409);
});

test('abandoning a voluntary retry preserves the original graded result and completed task',async t=>{
  const {sqlite,env,ids,params,content}=await setup(t);const original=await ready(env,params,content);await call(env,'submit',{...original,event_id:randomUUID()});
  const retry=await call(env,'start',{...params,event_id:randomUUID(),retry:true});const p={actor_id:ids.studentUser,attempt_id:retry.body.attempt.id,event_id:randomUUID()};
  assert.equal((await call(env,'abandon',p)).status,200);assert.equal((await call(env,'abandon',p)).body.idempotent,true);
  assert.equal(sqlite.prepare('SELECT status FROM study_tasks WHERE id=?').get(ids.task).status,'completed');
  assert.equal((await call(env,'session',params)).body.attempt.id,original.attempt_id);
  assert.equal(sqlite.prepare('SELECT attempts_count FROM student_unit_progress').get().attempts_count,1);
});

test('five attempts per student local day cap retries while resume and a new day remain available',async t=>{
  const {sqlite,env,params,content}=await setup(t);
  for(let i=0;i<5;i++){
    const p=await ready(env,params,content);
    const resumed=await call(env,'start',{...params,event_id:randomUUID(),retry:true});assert.equal(resumed.body.attempt.id,p.attempt_id);
    assert.equal((await call(env,'submit',{...p,event_id:randomUUID()})).status,200);
  }
  const capped=await call(env,'start',{...params,event_id:randomUUID(),retry:true});assert.equal(capped.status,429);assert.equal(capped.body.error,'attempt_daily_limit');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM learning_attempts').get().count,5);
  assert.equal((await call(env,'start',{...params,event_id:randomUUID()})).status,200);
  sqlite.prepare("UPDATE learning_attempts SET started_at='2020-01-01T00:00:00Z'").run();
  assert.equal((await call(env,'start',{...params,event_id:randomUUID(),retry:true})).status,201);
});
