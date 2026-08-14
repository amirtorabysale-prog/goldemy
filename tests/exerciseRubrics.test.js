import test from 'node:test'; import assert from 'node:assert/strict';
import { EXERCISE_KINDS, scoreExercise } from '../server/services/exerciseRubrics.js';
test('همه نوع‌های تمرین در رجیستری قابل توسعه ثبت شده‌اند', () => assert.deepEqual(EXERCISE_KINDS, ['draw-trendline','support-resistance','channel','valid-breakout','entry','stop-loss','take-profit','position-size']));
test('Rubric عددی نمره تفکیکی و بازخورد فارسی می‌دهد', () => { const r=scoreExercise({kind:'stop-loss',criteria:{rubric:{expected:{risk:2,accuracy:100},tolerance:{risk:1,accuracy:10}}}},{values:{risk:2,accuracy:95}}); assert.equal(r.ok,true); assert.deepEqual(r.breakdown,{risk:100,accuracy:50}); assert.equal(r.score,75); assert.ok(r.feedback.every(Boolean)); });
test('تمرین بدون Rubric قابل نمره‌دهی نیست', () => assert.equal(scoreExercise({kind:'entry',criteria:{}},{values:{}}).ok,false));
