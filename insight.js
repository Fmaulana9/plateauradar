// PlateauRadar insight engine — pure functions over Hevy workout data.
// Hevy workout shape: {id,title,start_time,exercises:[{title,exercise_template_id,sets:[{type,weight_kg,reps,rpe}]}]}
(function (root) {
  function epley(weight, reps) { return reps > 0 ? weight * (1 + reps / 30) : 0; }

  // Per-exercise session series: best estimated 1RM + hard-set count per workout date.
  function exerciseSeries(workouts) {
    const byEx = {};
    const sorted = [...workouts].sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
    for (const w of sorted) {
      for (const ex of w.exercises || []) {
        const sets = (ex.sets || []).filter(s => s.type !== 'warmup' && s.weight_kg > 0 && s.reps > 0);
        if (!sets.length) continue;
        const best = Math.max(...sets.map(s => epley(s.weight_kg, s.reps)));
        const volume = sets.reduce((t, s) => t + s.weight_kg * s.reps, 0);
        (byEx[ex.title] = byEx[ex.title] || []).push({
          date: w.start_time.slice(0, 10), best1rm: +best.toFixed(1),
          hardSets: sets.length, volume: Math.round(volume),
          topWeight: Math.max(...sets.map(s => s.weight_kg)),
        });
      }
    }
    return byEx;
  }

  // Plateau: >=4 sessions spanning >=21 days, best1rm gain <1% from first-half max to second-half max.
  function detectPlateau(series) {
    if (series.length < 4) return { plateau: false, reason: 'not-enough-sessions', sessions: series.length };
    const spanDays = (new Date(series.at(-1).date) - new Date(series[0].date)) / 864e5;
    const mid = Math.floor(series.length / 2);
    const firstMax = Math.max(...series.slice(0, mid).map(s => s.best1rm));
    const secondMax = Math.max(...series.slice(mid).map(s => s.best1rm));
    const gainPct = +(((secondMax - firstMax) / firstMax) * 100).toFixed(2);
    const plateau = spanDays >= 21 && gainPct < 1;
    return { plateau, sessions: series.length, spanDays: Math.round(spanDays), firstMax, secondMax, gainPct,
      reason: plateau ? 'flat-3-weeks' : (spanDays < 21 ? 'too-short' : 'still-progressing') };
  }

  // Weekly hard sets per exercise over trailing 4 weeks vs landmarks (MEV~8, MAV~16, MRV~22 sets/wk, Israetel-style heuristics, labelled as such).
  function weeklySets(series, now) {
    const cutoff = new Date(now || series.at(-1)?.date || Date.now()) - 28 * 864e5;
    const recent = series.filter(s => new Date(s.date) >= cutoff);
    const perWeek = +(recent.reduce((t, s) => t + s.hardSets, 0) / 4).toFixed(1);
    const zone = perWeek < 8 ? 'below-MEV' : perWeek <= 16 ? 'productive' : perWeek <= 22 ? 'high' : 'above-MRV';
    return { setsPerWeek: perWeek, zone };
  }

  function recommend(plateauInfo, weekly) {
    if (!plateauInfo.plateau) return 'Keep going: progress is still measurable. Re-check after 2 more weeks.';
    if (weekly.zone === 'below-MEV') return 'Plateau with low volume: add 2 hard sets/week for this lift before changing anything else.';
    if (weekly.zone === 'above-MRV' || weekly.zone === 'high') return 'Plateau at high volume: take a deload week at ~50% sets, then rebuild 2 sets/week lower.';
    return 'Plateau at productive volume: swap one variation (e.g. paused/tempo) for 3 weeks, keep top-set load, chase +1 rep.';
  }

  function analyze(workouts) {
    const byEx = exerciseSeries(workouts);
    return Object.entries(byEx).map(([exercise, series]) => {
      const p = detectPlateau(series), wk = weeklySets(series);
      return { exercise, series, plateau: p, weekly: wk, recommendation: recommend(p, wk) };
    }).sort((a, b) => (b.plateau.plateau - a.plateau.plateau) || b.series.length - a.series.length);
  }

  const api = { epley, exerciseSeries, detectPlateau, weeklySets, recommend, analyze };
  if (typeof module !== 'undefined') module.exports = api; else root.PlateauRadar = api;
})(typeof window !== 'undefined' ? window : globalThis);
