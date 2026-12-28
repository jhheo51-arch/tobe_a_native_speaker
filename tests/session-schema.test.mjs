import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const migration=await readFile(new URL('../supabase/migrations/0004_practice_session_mode_constraint.sql',import.meta.url),'utf8');
test('session constraint repair targets the legacy mode check and retains timestamp validation',()=>{
 assert.match(migration,/pg_get_constraintdef/i);
 assert.match(migration,/position\('mode' in lower\(legacy_check\)\)/i);
 assert.match(migration,/mode in\s*\(\s*'conversation'\s*,\s*'placement'\s*,\s*'toeic'\s*\)/i);
 assert.match(migration,/ended_at is null or ended_at >= started_at/i);
});
