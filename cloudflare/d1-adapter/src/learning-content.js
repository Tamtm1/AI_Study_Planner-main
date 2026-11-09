import { json } from './http.js';
export const parse = (value, fallback = null) => { try { return JSON.parse(value); } catch { return fallback; } };
export const previewAllowed = (env, p) => p.content_preview === true && !['production','staging'].includes(String(env.ENVIRONMENT ?? '').toLowerCase());
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value==='object'
  ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])) : value;
export async function learningContentHash(p) {
  const {content_hash,status,review,...version}=p.version;
  const body=JSON.stringify(canonical({unit:p.unit,version,questions:p.questions}));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}

export async function learningCatalog(env, p) {
  if (!p.student_id || !p.actor_id) return json({ error: 'invalid_input' },400);
  const student=await env.DB.prepare(`SELECT s.id FROM students s JOIN users u ON u.id=? AND u.is_active=1
    WHERE s.id=? AND s.archived_at IS NULL AND (s.user_id=u.id OR EXISTS
      (SELECT 1 FROM parent_student_links l JOIN parents pa ON pa.id=l.parent_id WHERE l.student_id=s.id AND pa.user_id=u.id))`)
    .bind(p.actor_id,p.student_id).first();
  if (!student) return json({ error:'not_found' },404);
  const rows=await env.DB.prepare(`SELECT lu.*,v.id AS version_id,v.version,v.content_hash,v.content_json,v.status,
    progress.mastery,progress.mastery_status,progress.next_review_at,progress.evidence_source,progress.latest_score,COALESCE(progress.attempts_count,0) AS attempts_count
    FROM learning_units lu JOIN curriculum_topics ct ON ct.id=lu.topic_id
    JOIN student_subjects ss ON ss.subject_id=ct.subject_id AND ss.student_id=?
    JOIN students s ON s.id=ss.student_id AND ct.grade=s.grade
    JOIN learning_unit_versions v ON v.unit_id=lu.id
    LEFT JOIN student_unit_progress progress ON progress.unit_id=lu.id AND progress.student_id=s.id
    WHERE lu.is_active=1 AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id=ss.curriculum_variant_id)
      AND (v.status='published' OR (?=1 AND v.status='draft'))
      AND v.version=(SELECT MAX(v2.version) FROM learning_unit_versions v2 WHERE v2.unit_id=lu.id
        AND (v2.status='published' OR (?=1 AND v2.status='draft')))
    ORDER BY lu.order_index,lu.id`).bind(p.student_id,Number(previewAllowed(env,p)),Number(previewAllowed(env,p))).all();
  const objectives=(await env.DB.prepare('SELECT unit_id,objective_key AS key,mastery,mastery_status,latest_score AS score,next_review_at FROM student_objective_progress WHERE student_id=?').bind(p.student_id).all()).results;
  const units=rows.results.map(r=>{
    const c=parse(r.content_json,{});
    const {content_json,...metadata}=r;
    return {...metadata,status:r.status==='draft'?'preview':r.status,completion_policy:c.completion_policy??'assessment_required',objectives:c.objectives??[],prerequisites:c.prerequisites??[],
      objective_scores:objectives.filter(o=>o.unit_id===r.id)};
  });
  const mastered=new Set(units.filter(u=>u.completion_policy!=='activity_evidence'&&u.mastery>=70&&['confirmed','provisional'].includes(u.mastery_status)
    &&['deterministic-v1','parent-rubric-v1'].includes(u.evidence_source)&&u.objectives.every(o=>u.objective_scores.some(p=>p.key===o.key&&p.mastery>=70))).map(u=>u.code));
  return json({units:units.map(u=>({...u,locked:u.prerequisites.some(code=>!mastered.has(code)),
    missing_prerequisites:u.prerequisites.filter(code=>!mastered.has(code)).map(code=>({code,title:units.find(p=>p.code===code)?.title??code}))}))});
}

const text = (v,max=4000) => typeof v==='string' && v.trim().length>0 && v.length<=max;
const types=['single_choice','multi_choice','short_fill','numeric','ordering','matching','short_answer'];
export function validateContent(p) {
  const unit=p.unit,version=p.version,questions=p.questions;
  if (!unit || !version || !text(unit.id,100) || !text(unit.topic_id,100) || !text(unit.code,120) || !text(unit.title,255) ||
    !Number.isInteger(unit.estimated_minutes) || unit.estimated_minutes<5 || unit.estimated_minutes>90 ||
    !Number.isInteger(unit.difficulty) || unit.difficulty<1 || unit.difficulty>5 || !text(version.id,100) ||
    !Number.isInteger(version.version) || version.version<1 || !text(version.content_hash,128) ||
    !['human','gemini_draft','mixed'].includes(version.origin) || !['draft','published','in_review'].includes(version.status) ||
    !Array.isArray(version.objectives) || version.objectives.length<1 || version.objectives.length>10 ||
    !Array.isArray(version.blocks) || version.blocks.length<1 || version.blocks.length>40 ||
    !Array.isArray(version.source_manifest) || version.source_manifest.length<1 ||
    !Array.isArray(questions) || questions.length<1 || questions.length>40) return 'invalid_learning_content';
  const objectives=new Set();
  if(!Array.isArray(version.prerequisites??[])||(version.prerequisites??[]).length>10||
    (version.prerequisites??[]).some(code=>!text(code,120)||code===unit.code)||
    new Set(version.prerequisites??[]).size!==(version.prerequisites??[]).length)return 'invalid_prerequisites';
  const policy=unit.completion_policy??version.completion_policy??'assessment_required';
  if(!['assessment_required','activity_evidence'].includes(policy)||
      (unit.completion_policy&&version.completion_policy&&unit.completion_policy!==version.completion_policy))return 'invalid_completion_policy';
  for(const o of version.objectives) {
    if(!text(o.key,80)||!text(o.text,1000)||objectives.has(o.key))return 'invalid_objectives';
    objectives.add(o.key);
  }
  const blocks=new Set();
  for(const b of version.blocks) {
    if(!text(b.id,100)||blocks.has(b.id)||!text(b.type,80)||!text(b.title,255)||(!text(b.body,16000)&&!Array.isArray(b.items)))return 'invalid_blocks';
    blocks.add(b.id);
  }
  const ids=new Set();
  for(const q of questions){
    if(!text(q.id,100)||ids.has(q.id)||!types.includes(q.type)||!['warmup','practice','exit'].includes(q.stage)||
      !objectives.has(q.objective_key)||!text(q.prompt,6000)||!Number.isFinite(q.weight??1)||(q.weight??1)<=0||(q.weight??1)>10||
      !q.answer_key||typeof q.answer_key!=='object')return 'invalid_questions';
    ids.add(q.id);
    const key=q.answer_key,answer=key.answer??key.correct_answer??key.correct_option_id??key.correct_option_ids;
    const options=q.options??[];
    if(!Array.isArray(options)||options.length>30||options.some(o=>!text(o.id,100)||!text(o.text,1500))||new Set(options.map(o=>o.id)).size!==options.length)return 'invalid_question_options';
    if(q.type==='single_choice' && !options.some(o=>o.id===answer))return 'invalid_answer_key';
    if(['multi_choice','ordering'].includes(q.type) && (!Array.isArray(answer)||!answer.length||answer.some(a=>!options.some(o=>o.id===a))||new Set(answer).size!==answer.length))return 'invalid_answer_key';
    if(q.type==='numeric' && (!Number.isFinite(Number(answer))|| (key.tolerance!==undefined && (!Number.isFinite(key.tolerance)||key.tolerance<0))))return 'invalid_answer_key';
    if(q.type==='short_fill' && !((Array.isArray(key.accepted_answers)&&key.accepted_answers.length>0)||typeof answer==='string'||Array.isArray(answer)))return 'invalid_answer_key';
    if(q.type==='matching' && (!answer||typeof answer!=='object'||Array.isArray(answer)))return 'invalid_answer_key';
    if(q.type==='short_answer' && !key.rubric)return 'invalid_answer_key';
    if(key.hints!==undefined&&(!Array.isArray(key.hints)||key.hints.length>3||key.hints.some(h=>!text(h,1500))))return 'invalid_hints';
    // Whitelisted templates are data only; arbitrary generated programs are never accepted.
    if(q.template){
      if(!Array.isArray(q.template.variants)||q.template.variants.length<1||q.template.variants.length>20)return 'invalid_question_template';
      for(const variant of q.template.variants){
        if(!variant?.presentation||!variant?.answer_key)return 'invalid_question_template';
        if(Object.keys(variant.presentation).some(key=>!['prompt','options','items','left_items','right_items','placeholder','unit'].includes(key)))return 'invalid_question_template';
        const {template,...base}=q;
        const expanded={...base,...variant.presentation,answer_key:{...q.answer_key,...variant.answer_key}};
        const error=validateContent({...p,questions:p.questions.map(item=>item.id===q.id?expanded:{...item,template:undefined})});
        if(error)return 'invalid_question_template';
      }
    }
  }
  for(const objective of objectives)if(!questions.some(q=>q.stage==='exit'&&q.required!==false&&q.objective_key===objective))return 'exit_objective_coverage_required';
  if(unit.completion_policy!=='activity_evidence'&&!questions.some(q=>q.stage==='exit'&&q.required!==false&&q.type!=='short_answer'))return 'deterministic_exit_required';
  if(JSON.stringify(p).length>180000)return 'learning_content_too_large';
  return null;
}

export async function publishLearningContent(env,p) {
  const error=validateContent(p);
  if(error)return json({error},422);
  const {unit,version,questions}=p;
  const review=version.review??p.review;
  if(version.status==='published'&&(!review||review.decision!=='approved'||review.content_hash!==version.content_hash||!text(review.reviewer,255)))
    return json({error:'content_review_required'},409);
  if(await learningContentHash(p)!==version.content_hash)return json({error:'content_hash_mismatch'},422);
  const existing=await env.DB.prepare('SELECT id,content_hash,status FROM learning_unit_versions WHERE id=? OR (unit_id=? AND version=?)')
    .bind(version.id,unit.id,version.version).first();
  if(existing){
    if(existing.id!==version.id||existing.content_hash!==version.content_hash)return json({error:'content_version_conflict'},409);
    if(existing.status==='retired'&&version.status!=='retired')return json({error:'content_version_retired'},409);
    if(version.status==='published'&&existing.status!=='published'){
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO content_reviews(id,version_id,content_hash,reviewer,decision,checklist_json,note)
          SELECT ?,?,?,?,'approved',?,? WHERE NOT EXISTS(SELECT 1 FROM content_reviews WHERE version_id=? AND content_hash=? AND reviewer=? AND decision='approved')`)
          .bind(crypto.randomUUID(),version.id,version.content_hash,review.reviewer,JSON.stringify(review.checklist??{}),review.note??review.notes??null,version.id,version.content_hash,review.reviewer),
        env.DB.prepare(`UPDATE learning_unit_versions SET status='published',reviewed_by=?,reviewed_at=?,published_at=datetime('now')
          WHERE id=? AND content_hash=? AND status IN ('draft','in_review')`)
          .bind(review.reviewer,review.reviewed_on??new Date().toISOString().slice(0,10),version.id,version.content_hash)
      ]);
      return json({unit_id:unit.id,version_id:version.id,status:'published',idempotent:false});
    }
    return json({unit_id:unit.id,version_id:existing.id,status:existing.status,idempotent:true});
  }
  const topic=await env.DB.prepare('SELECT id FROM curriculum_topics WHERE id=?').bind(unit.topic_id).first();
  if(!topic)return json({error:'topic_not_found'},404);
  const existingUnit=await env.DB.prepare('SELECT id,topic_id,code FROM learning_units WHERE id=? OR code=?').bind(unit.id,unit.code).first();
  if(existingUnit && (existingUnit.id!==unit.id||existingUnit.topic_id!==unit.topic_id||existingUnit.code!==unit.code))return json({error:'unit_identity_conflict'},409);
  const statements=[];
  if(!existingUnit) statements.push(env.DB.prepare(`INSERT INTO learning_units(id,topic_id,code,title,estimated_minutes,difficulty,order_index)
    VALUES(?,?,?,?,?,?,?)`).bind(unit.id,unit.topic_id,unit.code,unit.title,unit.estimated_minutes,unit.difficulty,unit.order_index??0));
  statements.push(env.DB.prepare(`INSERT INTO learning_unit_versions(id,unit_id,version,schema_version,content_json,source_manifest_json,
    origin,model,prompt_version,content_hash,status) VALUES(?,?,?,?,?,?,?,?,?,?,'draft')`)
    .bind(version.id,unit.id,version.version,version.schema_version??'learning-v1',JSON.stringify({objectives:version.objectives,prerequisites:version.prerequisites??[],blocks:version.blocks,completion_policy:unit.completion_policy??'assessment_required'}),
      JSON.stringify(version.source_manifest),version.origin,version.model??null,version.prompt_version??null,version.content_hash));
  questions.forEach((q,index)=>{
    const presentation={prompt:q.prompt,options:q.options??[]};
    for(const f of ['items','left_items','right_items','placeholder','unit'])if(q[f]!==undefined)presentation[f]=q[f];
    statements.push(env.DB.prepare(`INSERT INTO question_items(id,version_id,objective_key,type,stage,presentation_json,weight,required,order_index) VALUES(?,?,?,?,?,?,?,?,?)`)
      .bind(q.id,version.id,q.objective_key,q.type,q.stage,JSON.stringify(presentation),q.weight??1,Number(q.required!==false),index));
    statements.push(env.DB.prepare('INSERT INTO question_answer_keys(question_id,answer_json,scorer_version) VALUES(?,?,?)')
      .bind(q.id,JSON.stringify(q.answer_key),'deterministic-v1'));
    if(q.template)statements.push(env.DB.prepare('INSERT INTO question_templates(question_id,template_json) VALUES(?,?)').bind(q.id,JSON.stringify(q.template)));
  });
  if(review)statements.push(env.DB.prepare(`INSERT INTO content_reviews(id,version_id,content_hash,reviewer,decision,checklist_json,note) VALUES(?,?,?,?,?,?,?)`)
    .bind(crypto.randomUUID(),version.id,review.content_hash,review.reviewer,review.decision,JSON.stringify(review.checklist??{}),review.note??review.notes??null));
  if(version.status!=='draft')statements.push(env.DB.prepare(`UPDATE learning_unit_versions SET status=?,reviewed_by=?,reviewed_at=CASE WHEN ?='published' THEN datetime('now') ELSE NULL END,
    published_at=CASE WHEN ?='published' THEN datetime('now') ELSE NULL END WHERE id=?`)
    .bind(version.status,review?.reviewer??null,version.status,version.status,version.id));
  try{await env.DB.batch(statements);}catch(error){
    const recorded=await env.DB.prepare('SELECT id,content_hash,status FROM learning_unit_versions WHERE id=?').bind(version.id).first();
    if(recorded?.content_hash===version.content_hash)return json({unit_id:unit.id,version_id:recorded.id,status:recorded.status,idempotent:true});
    throw error;
  }
  return json({unit_id:unit.id,version_id:version.id,status:version.status,idempotent:false},201);
}

export async function retireLearningContent(env,p){
  if(!text(p.version_id,100)||!text(p.reviewer,255)||!text(p.reason,2000))return json({error:'invalid_input'},400);
  const version=await env.DB.prepare('SELECT * FROM learning_unit_versions WHERE id=?').bind(p.version_id).first();
  if(!version)return json({error:'not_found'},404);
  if(version.status==='retired')return json({version_id:version.id,status:'retired',idempotent:true});
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO content_reviews(id,version_id,content_hash,reviewer,decision,checklist_json,note)
      SELECT ?,id,?,?,'changes_requested','{}',? FROM learning_unit_versions WHERE id=? AND status!='retired'`)
      .bind(crypto.randomUUID(),version.content_hash,p.reviewer,p.reason,version.id),
    env.DB.prepare("UPDATE learning_unit_versions SET status='retired' WHERE id=? AND status!='retired'").bind(version.id)
  ]);
  return json({version_id:version.id,status:'retired',idempotent:false});
}
