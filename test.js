const test = require('node:test');
const assert = require('node:assert/strict');
const {planDinner, clockLabel} = require('./planner');
const pie = {name:'Пирог',temp:180,minutes:35,wait:60};
const veg = {name:'Овощи',temp:200,minutes:40,wait:5};
test('example with temperature transition', () => {
  const p = planDinner([veg,pie],1140,15,5);
  assert.deepEqual([p.start,...p.steps.flatMap(s=>[s.start,s.end]),p.worst],[1045,1060,1095,1100,1140,0]);
});
test('conflict survives a shift in serving time', () => {
  for (const t of [1140,1170]) assert.equal(planDinner([{...pie,wait:20},veg],t,15,5).worst,25);
});
test('same temperature and previous day', () => {
  const p = planDinner([pie,{...veg,temp:180,wait:0}],30,15,20);
  assert.equal(clockLabel(p.start),'23:00 (-1 дн.)');
  assert.equal(p.steps[0].end,p.steps[1].start);
});
test('six immediate servings, shortest waits last', () => {
  const p = planDinner(Array.from({length:6},(_,i)=>({...pie,minutes:i+1,wait:0})),600,0,0);
  assert.equal(p.worst,15);
  assert.equal(p.total,35);
});
