import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeRecord,normalizeWorkspace,mergeWorkspace} from './management.mjs'
const record={scope:'pharma',type:'Qualitätssicherung',id:'test1',name:'Planung',status:'open',due:'2027-01-02'}
test('valid record, no implicit release',()=>{assert.equal(normalizeRecord(record).status,'open');assert.throws(()=>normalizeRecord({...record,status:'released'}))})
test('scope isolation',()=>assert.throws(()=>normalizeRecord({...record,scope:'recreation'})))
test('invalid date and duplicate rejection',()=>{assert.throws(()=>normalizeRecord({...record,due:'2027-02-31'}));assert.throws(()=>normalizeWorkspace({schemaVersion:1,records:[record,record]}))})
test('merge preserves records and rejects collisions',()=>{const one=normalizeRecord(record),two=normalizeRecord({...record,id:'test2'});assert.equal(mergeWorkspace([one],[two]).length,2);assert.equal(mergeWorkspace([one],[one]).length,1);assert.throws(()=>mergeWorkspace([one],[{...one,name:'Changed'}]))})
