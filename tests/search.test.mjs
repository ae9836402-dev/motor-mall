import test from 'node:test';
import assert from 'node:assert';
import { matches } from '../public/src/features/search/search.logic.js';

const part = { name: 'تيل فرامل', partNumber: 'AB12', modelIds: ['m1'], yearFrom: 2010, yearTo: 2015 };
test('قطعة مناسبة للموديل والسنة', () => assert.ok(matches(part, { modelId: 'm1', year: 2012, text: 'ab12' })));
test('سنة بره المدى', () => assert.ok(!matches(part, { year: 2020 })));
