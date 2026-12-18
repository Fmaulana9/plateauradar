const assert = require('assert');
const PR = require('./insight.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const mk = (date, title, w, reps, sets) => ({ start_time: date + 'T10:00:00Z', exercises: [{ title, sets: Array.from({length: sets}, () => ({ type: 'normal', weight_kg: w, reps })) }] });

t('epley', () => assert(Math.abs(PR.epley(100, 5) - 116.67) < 0.01));
t('warmup excluded', () => {
  const s = PR.exerciseSeries([{ start_time: '2026-12-01T10:00:00Z', exercises: [{ title: 'Squat', sets: [{type:'warmup',weight_kg:60,reps:5},{type:'normal',weight_kg:100,reps:5}] }] }]);
  assert.strictEqual(s.Squat[0].hardSets, 1); assert.strictEqual(s.Squat[0].topWeight, 100);
});
t('plateau detected flat 4wk', () => {
  const w = ['2026-11-02','2026-11-09','2026-11-16','2026-11-23','2026-11-30'].map(d => mk(d, 'Bench Press', 80, 5, 4));
  const r = PR.analyze(w)[0]; assert.strictEqual(r.plateau.plateau, true); assert.match(r.recommendation, /variation|deload|add/);
});
t('progressing not plateau', () => {
  const w = [['2026-11-02',80],['2026-11-09',82.5],['2026-11-16',85],['2026-11-23',87.5],['2026-11-30',90]].map(([d,kg]) => mk(d,'Bench Press',kg,5,4));
  assert.strictEqual(PR.analyze(w)[0].plateau.plateau, false);
});
t('too few sessions', () => assert.strictEqual(PR.detectPlateau([{date:'2026-12-01',best1rm:100}]).plateau, false));
t('weekly zones', () => {
  const low = PR.weeklySets([{date:'2026-12-15',hardSets:4}], '2026-12-18'); assert.strictEqual(low.zone, 'below-MEV');
  const high = PR.weeklySets(Array.from({length:8},(_,i)=>({date:'2026-12-1'+i,hardSets:12})), '2026-12-18'); assert.strictEqual(high.zone, 'above-MRV');
});
t('recommend branches', () => {
  assert.match(PR.recommend({plateau:true},{zone:'below-MEV'}), /add 2/);
  assert.match(PR.recommend({plateau:true},{zone:'high'}), /deload/);
  assert.match(PR.recommend({plateau:false},{zone:'productive'}), /Keep going/);
});
console.log(n + '/7 tests passed');
