'use strict';
const assert = require('node:assert/strict');
const h = require('./run-membership-sync');
const nf = require('./run-normal-flow-12');
const record = require('../../../cloudfunctions/oilRecord');

async function main() {
  const seed = nf.makeWorld();
  for (let i = 0; i < 5; i++) {
    seed.oil_records.push({
      _id: 'fuel' + i, user_openid: 'openid-user', tenant_id: 'tenant-flow-sim', request_id: 'order' + i,
      amount: 40, recorded_at: new Date(Date.now() - (i + 0.5)*86400000), confirmed: true, deleted: false,
    });
  }
  const extras = [{deleted:true}, {confirmed:false}, {tenant_id:'other'}, {user_openid:'other'}, {request_id:''}];
  extras.forEach((data,i) => seed.oil_records.push({
    ...seed.oil_records[0], _id:'other'+i, request_id:'extra'+i,
    amount:900, recorded_at:new Date(Date.now()), ...data,
  }));
  const tokens = nf.activate(seed);
  h.setWX({OPENID:'openid-user', APPID:'offline', ENV:'offline-only'});
  const event = {schemaVersion:2,action:'mySummary',contextToken:tokens.user};
  const read = async extra => (await record.main({...event,...extra})).data;
  const plain = await read({});
  const summary = await read({includeOilEstimate:true});
  assert(!Object.hasOwn(plain, 'oilEstimate'));
  assert.deepEqual(summary.oilEstimate,{eligible:true,remainingLitres:20,remainPercent:50});
  assert.equal(summary.outstandingCents, plain.outstandingCents);
  const list = (await record.main({action:'list'})).data;
  assert.equal(list.oilEstimate.remainingLitres,20);
  assert.equal(list.oilReminder.unavailable,true);
  assert.equal(nf.rows('oil_reminder_profiles').length,0);
  assert.equal((await record.main({...event,includeOilEstimate:'yes'})).code,'INVALID_PARAM');
  assert.equal((await record.main({...event,includeOilEstimate:true,contextToken:tokens.owner})).code,'FORBIDDEN');
  console.log('R11-FUEL PASS=1 FAIL=0 MOCK_ONLY');
}
main().catch(err=>{ console.error(err);process.exitCode=1; });
