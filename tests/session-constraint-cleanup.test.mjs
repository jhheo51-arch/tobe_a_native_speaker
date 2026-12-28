import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const migration=await readFile(new URL('../supabase/migrations/0005_session_timestamp_constraint_cleanup.sql',import.meta.url),'utf8');
test('session constraint cleanup only renames the known end-time invariant',()=>{
 assert.match(migration,/pg_get_constraintdef/i);
 assert.match(migration,/ended_at IS NULL/i);
 assert.match(migration,/ended_at >= started_at/i);
 assert.match(migration,/position\('mode' in lower\(legacy_check\)\)=0/i);
 assert.match(migration,/add constraint practice_sessions_end_time_check/i);
});
