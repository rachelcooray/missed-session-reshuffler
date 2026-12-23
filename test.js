// Checks every rule against random weeks, every set of missed days and every reason.
const { TYPES, minutes, reshuffle, explain } = require('./reshuffle.js');
const keys = Object.keys(TYPES), hard = t => !!t && TYPES[t].hard;
let n = 0, fail = 0;
const check = (ok, why, ...a) => { if (!ok && fail++ < 8) console.log('FAIL', why, JSON.stringify(a)); };
const weeks = [['rest','intervals','easy','tempo','rest','easy','long'], ['strength','intervals','easy','strength','tempo','rest','long']];
for (let i = 0; i < 25; i++) weeks.push(Array.from({ length: 7 }, () => keys[Math.floor(Math.random() * 6)]));
for (const w of weeks) for (let m = 1; m < 128; m++) for (const r of ['busy', 'tired', 'ill']) {
  const missed = [0,1,2,3,4,5,6].filter(i => m >> i & 1), s = Math.max(...missed) + 1;
  const p = reshuffle(w, missed, r); n++;
  for (let i = 0; i < 7; i++) {
    if (missed.includes(i)) check(p[i].type === null, 'missed day filled', w, missed, r);
    else if (i < s) check(p[i].type === w[i], 'past day changed', w, missed, r);
    if (i >= s && hard(p[i].type)) check(!hard(p[i - 1].type), 'hard days back to back', w, missed, r, p);
    if (i >= s && r === 'ill') check(!hard(p[i].type), 'hard after illness', w, missed);
  }
  if (r === 'tired' && s < 7) check(!hard(p[s].type), 'hard when tired', w, missed);
  check(minutes(p.map(x => x.type)) <= minutes(w), 'more minutes than planned', w, missed, r, p);
  const live = p.slice(s).filter(x => x.type && x.type !== 'rest').map(x => x.from);
  check(new Set(live).size === live.length, 'session duplicated', w, missed, r);
  explain(w, missed, r, p);
}
console.log(`${n} cases, ${fail} failures`); process.exit(fail ? 1 : 0);
