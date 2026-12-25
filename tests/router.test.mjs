import test from 'node:test';
import assert from 'node:assert';
import { pathFromHash } from '../public/src/shared/router.js';

test('الرابط الفاضي يفتح الرئيسية', () => assert.equal(pathFromHash(''), '/'));
test('رابط الدخول', () => assert.equal(pathFromHash('#/login'), '/login'));
