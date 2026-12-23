// Pure planning logic: no DOM, so the page and the tests run the same code.
const TYPES = {
  long:      { name: 'Long run',  min: 90, hard: true,  value: 8 },
  intervals: { name: 'Intervals', min: 50, hard: true,  value: 5 },
  tempo:     { name: 'Tempo',     min: 45, hard: true,  value: 4 },
  strength:  { name: 'Strength',  min: 30, hard: false, value: 1.5 },
  easy:      { name: 'Easy run',  min: 40, hard: false, value: 1 },
  rest:      { name: 'Rest',      min: 0,  hard: false, value: 1 },
};
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const minutes = week => week.reduce((t, s) => t + (s ? TYPES[s].min : 0), 0);

// week: 7 type keys. missed: day indexes. reason: 'busy' | 'tired' | 'ill'.
// Returns 7 entries {type, from}; a missed day has type null, from is the original day.
function reshuffle(week, missed, reason = 'busy') {
  const plan = week.map((type, i) => ({ type, from: i }));
  if (!missed.length) return plan;
  missed.forEach(i => (plan[i] = { type: null, from: i }));
  const start = Math.max(...missed) + 1;

  if (reason === 'ill') { // never chase a session after illness or pain
    for (let i = start; i < 7; i++) {
      const t = week[i];
      const type = i === start || t === 'strength' || t === 'rest' ? 'rest' : 'easy';
      plan[i] = { type, from: i };
    }
    return plan;
  }

  const pool = [...missed, ...week.keys()].filter((d, k, a) => a.indexOf(d) === k && (missed.includes(d) || d >= start));
  const budget = minutes(week);
  let best = null;
  const place = (day, used, chosen, score, hardBefore) => {
    if (day === 7) {
      const total = minutes(week.map((t, i) => (missed.includes(i) ? null : i < start ? t : chosen[i - start].type)));
      if (total <= budget && (!best || score > best.score + 1e-9)) best = { score, chosen };
      return;
    }
    for (const d of pool) {
      if (used.includes(d)) continue;
      const t = TYPES[week[d]];
      if (t.hard && (hardBefore || (reason === 'tired' && day === start))) continue;
      const cost = d === day ? 0 : 0.6 + 0.05 * Math.abs(d - day);
      place(day + 1, [...used, d], [...chosen, { type: week[d], from: d }], score + t.value - cost, t.hard);
    }
    place(day + 1, used, [...chosen, { type: 'rest', from: day }], score, false);
  };
  const last = plan[start - 1]; // always a missed day, so never hard
  place(start, [], [], 0, !!(last.type && TYPES[last.type].hard));
  if (best) best.chosen.forEach((c, k) => (plan[start + k] = c));
  return plan;
}

function explain(week, missed, reason, plan) {
  if (!missed.length) return [];
  const out = [], start = Math.max(...missed) + 1;
  if (start > 6) return ['The week is over, so nothing moves. Start next week as planned and do not add the missed session on top.'];
  if (reason === 'ill') return [
    `${DAYS[start]} becomes rest, and every hard session left this week becomes easy.`,
    'Nothing you missed is made up. If you are in pain or still unwell, speak to a doctor or physio before training.'];
  if (reason === 'tired') out.push(`${DAYS[start]} stays easy, because you said you were tired.`);
  const kept = plan.slice(start);
  missed.forEach(d => {
    if (week[d] === 'rest') return;
    const at = kept.findIndex(c => c.from === d && c.type === week[d]);
    out.push(at >= 0
      ? `${TYPES[week[d]].name} moved from ${DAYS[d]} to ${DAYS[start + at]}, the best free spot with no hard day next to it.`
      : `Dropped: ${TYPES[week[d]].name} from ${DAYS[d]}. ${TYPES[week[d]].hard ? 'Fitting it in would put hard days back to back or cost a more important session.' : 'It matters too little to disturb the rest of the week.'}`);
  });
  for (let d = start; d < 7; d++) {
    const at = kept.findIndex(c => c.from === d && c.type === week[d]);
    const n = TYPES[week[d]].name;
    if (at < 0 && week[d] === 'rest') out.push(`${DAYS[d]}'s rest day is used, because the day you missed was already a rest.`);
    else if (at < 0) out.push(`Dropped: ${n} on ${DAYS[d]}, to make room for a session that matters more.`);
    else if (at + start !== d && week[d] !== 'rest') out.push(`${n} moved from ${DAYS[d]} to ${DAYS[start + at]}${TYPES[week[d]].hard ? ' to keep hard days apart' : ''}.`);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { TYPES, DAYS, minutes, reshuffle, explain };
