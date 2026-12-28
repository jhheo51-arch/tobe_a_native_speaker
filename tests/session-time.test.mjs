import test from 'node:test';
import assert from 'node:assert/strict';
import {safeSessionEndTime} from '../src/lib/session-time.mjs';

test('session end time never precedes the database start time',()=>{
 const startedAt='2026-12-27T12:00:00.500Z';
 assert.equal(safeSessionEndTime(startedAt,Date.parse('2026-12-27T11:59:59.000Z')),startedAt);
});

test('session end time preserves a later client time',()=>{
 const startedAt='2026-12-27T12:00:00.500Z';
 assert.equal(safeSessionEndTime(startedAt,Date.parse('2026-12-27T12:03:00.000Z')),'2026-12-27T12:03:00.000Z');
});

test('session end time rejects missing database start time',()=>{
 assert.throws(()=>safeSessionEndTime(null),/valid database session start time/);
});
