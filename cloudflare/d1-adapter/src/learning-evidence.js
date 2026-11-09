// Shared transaction statements for deterministic and linked-parent rubric evidence.
// Callers must claim an attempt with a fresh mutation token before executing these.
import { masterySignal,reviewDays } from './learning-scoring.js';

export function evidenceStatements(env,{a,task,scored,items,confidence,now,next,signal,delayed,confirmed,sameDay,today,token,source='deterministic-v1'}){
  const statements=[];
      for(const objective of scored.objective_scores){
        statements.push(env.DB.prepare(`INSERT INTO mastery_events(id,student_id,topic_id,unit_id,attempt_id,objective_key,evidence_type,score,weight,occurred_at,source)
          SELECT ?,student_id,?,?,id,?,?,?,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?`)
          .bind(crypto.randomUUID(),task.topic_id,task.learning_unit_id,objective.key,delayed?'delayed_review':'assessment',objective.evidence_score,sameDay?0:delayed?0.6:0.4,now,source,a.id,token));
        const objectiveSignal=masterySignal(objective.evidence_score,100,confidence);
        const objectiveConfirmed=delayed&&objective.score>=70&&source==='deterministic-v1';
        statements.push(env.DB.prepare(`INSERT INTO student_objective_progress(student_id,unit_id,objective_key,mastery,mastery_status,latest_score,last_studied_at,next_review_at,evidence_source)
          SELECT student_id,?,?,?,?,?,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?
          ON CONFLICT(student_id,unit_id,objective_key) DO UPDATE SET
            mastery=CASE WHEN ? THEN student_objective_progress.mastery WHEN ? THEN 0.4*student_objective_progress.mastery+0.6*?
              ELSE 0.6*student_objective_progress.mastery+0.4*excluded.mastery END,
            mastery_status=CASE WHEN ? THEN student_objective_progress.mastery_status ELSE excluded.mastery_status END,
            latest_score=CASE WHEN julianday(excluded.last_studied_at)>=julianday(student_objective_progress.last_studied_at) THEN excluded.latest_score ELSE student_objective_progress.latest_score END,last_studied_at=MAX(student_objective_progress.last_studied_at,excluded.last_studied_at),
            next_review_at=CASE WHEN ? THEN student_objective_progress.next_review_at ELSE excluded.next_review_at END,evidence_source=excluded.evidence_source,updated_at=datetime('now')`)
          .bind(task.learning_unit_id,objective.key,objectiveSignal,objectiveConfirmed?'confirmed':'provisional',objective.score,now,
            new Date(Date.parse(`${today}T00:00:00Z`)+reviewDays(objectiveSignal,objectiveConfirmed)*86400000).toISOString().slice(0,10),source,a.id,token,Number(Boolean(sameDay)),Number(delayed),objective.evidence_score,Number(Boolean(sameDay)),Number(Boolean(sameDay))));
      }
      statements.push(env.DB.prepare(`INSERT INTO student_unit_progress(student_id,unit_id,mastery,mastery_status,best_score,latest_score,attempts_count,last_studied_at,next_review_at,evidence_source)
        SELECT student_id,?,?,?,score,score,1,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?
        ON CONFLICT(student_id,unit_id) DO UPDATE SET
          mastery=CASE WHEN ? THEN student_unit_progress.mastery WHEN ? THEN 0.4*COALESCE(student_unit_progress.mastery,excluded.mastery)+0.6*?
            ELSE 0.6*COALESCE(student_unit_progress.mastery,excluded.mastery)+0.4*excluded.mastery END,
          mastery_status=CASE WHEN ? THEN student_unit_progress.mastery_status ELSE excluded.mastery_status END,
          best_score=MAX(COALESCE(student_unit_progress.best_score,0),excluded.best_score),latest_score=CASE WHEN student_unit_progress.last_studied_at IS NULL OR julianday(excluded.last_studied_at)>=julianday(student_unit_progress.last_studied_at) THEN excluded.latest_score ELSE student_unit_progress.latest_score END,
          attempts_count=student_unit_progress.attempts_count+1,last_studied_at=MAX(COALESCE(student_unit_progress.last_studied_at,excluded.last_studied_at),excluded.last_studied_at),
          next_review_at=CASE WHEN ? THEN student_unit_progress.next_review_at ELSE excluded.next_review_at END,evidence_source=excluded.evidence_source,updated_at=datetime('now')`)
        .bind(task.learning_unit_id,signal,confirmed?'confirmed':'provisional',now,next,source,a.id,token,Number(Boolean(sameDay)),Number(delayed),scored.evidence_score,Number(Boolean(sameDay)),Number(Boolean(sameDay))));
      statements.push(env.DB.prepare(`INSERT INTO student_topic_progress(student_id,topic_id,mastery,sessions_count,last_studied_at,next_review_at,algorithm_version,mastery_status,evidence_count)
        SELECT a.student_id,?,(SELECT AVG(up.mastery) FROM student_unit_progress up JOIN learning_units lu ON lu.id=up.unit_id WHERE up.student_id=a.student_id AND lu.topic_id=?),1,?,?,'evidence-v2',?,1
        FROM learning_attempts a WHERE a.id=? AND a.mutation_token=?
        ON CONFLICT(student_id,topic_id) DO UPDATE SET mastery=excluded.mastery,sessions_count=student_topic_progress.sessions_count+1,
          last_studied_at=MAX(COALESCE(student_topic_progress.last_studied_at,excluded.last_studied_at),excluded.last_studied_at),next_review_at=excluded.next_review_at,algorithm_version='evidence-v2',mastery_status=excluded.mastery_status,
          evidence_count=student_topic_progress.evidence_count+1,updated_at=datetime('now')`)
        .bind(task.topic_id,task.topic_id,now,next,confirmed?'confirmed':'provisional',a.id,token));
      statements.push(env.DB.prepare(`UPDATE student_topic_progress SET mastery_status=CASE WHEN NOT EXISTS
          (SELECT 1 FROM learning_units lu LEFT JOIN student_unit_progress up ON up.unit_id=lu.id AND up.student_id=student_topic_progress.student_id
          WHERE lu.topic_id=student_topic_progress.topic_id AND lu.is_active=1 AND (up.mastery_status IS NULL OR up.mastery_status!='confirmed'))
          THEN 'confirmed' ELSE 'provisional' END,
        next_review_at=(SELECT MIN(up.next_review_at) FROM student_unit_progress up JOIN learning_units lu ON lu.id=up.unit_id
          WHERE up.student_id=student_topic_progress.student_id AND lu.topic_id=student_topic_progress.topic_id)
        WHERE student_id=? AND topic_id=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=?)`)
        .bind(task.student_id,task.topic_id,a.id,token));
      for(const i of items.filter(i=>i.question.stage==='exit'&&i.grade.correct===false))statements.push(env.DB.prepare(`INSERT INTO student_misconceptions(student_id,unit_id,code,last_seen_at)
        SELECT student_id,?,?,? FROM learning_attempts WHERE id=? AND mutation_token=?
        ON CONFLICT(student_id,unit_id,code) DO UPDATE SET occurrences=student_misconceptions.occurrences+1,last_seen_at=excluded.last_seen_at,status='active'`)
        .bind(task.learning_unit_id,i.grade.feedback_code,now,a.id,token));
      for(const objective of scored.objective_scores.filter(o=>o.score===100))statements.push(env.DB.prepare(`UPDATE student_misconceptions SET status='resolved'
        WHERE student_id=? AND unit_id=? AND code=? AND EXISTS(SELECT 1 FROM learning_attempts WHERE id=? AND mutation_token=?)`)
        .bind(task.student_id,task.learning_unit_id,`objective:${objective.key}`,a.id,token));
  return statements;
}
