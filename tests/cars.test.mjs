import test from 'node:test';
import assert from 'node:assert/strict';
import { filterParts } from '../public/modules/parts/logic.js';
import { parseCars } from '../public/core/cars.js';

test('فلترة العربية والسنة والحالة', () => {
  const parts = [{ title: 'a', condition: 'new', fits: [{ make: 'نيسان', model: 'صني', from: 2010, to: 2015 }, { make: 'كيا', model: '' }] }, { title: 'b', fits: [{ make: '*' }] }, { title: 'c' }];
  const names = (f) => filterParts(parts, f).map((p) => p.title).join('');
  assert.equal(names({ make: 'نيسان', model: 'صني', year: '2012' }), 'ab');
  assert.equal(names({ make: 'نيسان', year: '2020' }), 'b');
  assert.equal(names({ make: 'كيا', model: 'ريو' }), 'ab');
  assert.equal(names({ cond: 'new' }), 'a');
  assert.deepEqual(parseCars('كيا|ريو، سيراتو')[0].models, ['ريو', 'سيراتو']);
});
