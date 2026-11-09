import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { instantiateQuestion, scoreQuestion } from '../src/learning-scoring.js';

test('all v2 banks score accepted and rejected responses and keep private keys out of presentations', () => {
  const pack = JSON.parse(readFileSync(new URL('../../../document/learning-content/packs/local-v2.json', import.meta.url), 'utf8'));
  let checked = 0;
  const assessed = pack.units.filter(unit => unit.completion_policy === 'assessment_required');
  assert.equal(assessed.length, 304);
  for (const unit of assessed) {
    assert.ok(unit.questions.some(q => q.stage === 'exit' && q.template), `${unit.code} needs an exit bank`);
    for (const q of unit.questions.filter(q => q.template)) {
      for (const variant of q.template.variants) {
        const key = { tolerance: q.tolerance, ...variant.answer_key };
        const { question } = instantiateQuestion({ ...q, presentation_json: JSON.stringify(variant.presentation) }, key, () => 0.25);
        assert.equal(scoreQuestion(question, key, key.answer).score, 100, `${unit.code}: accepted response`);
        let rejected;
        if (q.type === 'single_choice') rejected = question.options.find(o => o.id !== key.answer).id;
        else if (q.type === 'numeric') rejected = Number(key.answer) + Math.max(1, 2 * (key.tolerance ?? 0));
        else if (q.type === 'multi_choice' || q.type === 'ordering') rejected = [];
        else if (q.type === 'matching') rejected = {};
        else rejected = '__not_an_accepted_answer__';
        assert.equal(scoreQuestion(question, key, rejected).score, 0, `${unit.code}: rejected response`);
        if (q.type === 'numeric') {
          assert.equal(scoreQuestion(question, key, '').score, 0);
          if (key.tolerance > 0) {
            assert.equal(scoreQuestion(question, key, Number(key.answer) + key.tolerance * 0.9).score, 100);
            assert.equal(scoreQuestion(question, key, Number(key.answer) + key.tolerance * 1.1).score, 0);
          }
        }
        for (const privateField of ['answer', 'answer_key', 'accepted_answers', 'rubric', 'hints', 'explanation']) {
          assert.equal(Object.hasOwn(question, privateField), false, `${unit.code}: private ${privateField}`);
        }
        checked++;
      }
    }
  }
  assert.equal(checked, 2955);
});
