// Regelbasierte Briefings aus WHOOP-Daten (API v2). Keine externen Abhängigkeiten,
// damit die Logik lokal mit echten Daten getestet werden kann.

export const TZ = 'Europe/Berlin';
const MIN = 60 * 1000;

// ---------- Zeit-Helfer (Europe/Berlin) ----------
export function berlin(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short',
  }).formatToParts(new Date(date));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return {
    key: `${p.year}-${p.month}-${p.day}`,
    hour: Number(p.hour),
    minute: Number(p.minute),
    minutes: Number(p.hour) * 60 + Number(p.minute),
    weekend: p.weekday === 'Sat' || p.weekday === 'Sun',
    weekday: p.weekday,
  };
}

export function fmtDur(ms) {
  const total = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h} h ${String(m).padStart(2, '0')}`;
}

function fmtClock(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const num = (v, d = 0) => Number(v).toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const i = Math.floor(s.length / 2);
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
};

function trend(value, base, invert = false) {
  if (base == null || value == null || base === 0) return '';
  const rel = (value - base) / base;
  if (Math.abs(rel) < 0.03) return '→';
  const up = rel > 0;
  return up ? '↑' : '↓';
}

// ---------- Datenaufbereitung ----------
export function asleepMs(s) {
  const st = s?.score?.stage_summary;
  if (!st) return 0;
  return st.total_in_bed_time_milli - st.total_awake_time_milli - (st.total_no_data_time_milli || 0);
}

export function needMs(s) {
  const n = s?.score?.sleep_needed;
  if (!n) return null;
  return n.baseline_milli + n.need_from_sleep_debt_milli + n.need_from_recent_strain_milli + n.need_from_recent_nap_milli;
}

const scored = (arr) => (arr || []).filter((r) => r.score_state === 'SCORED' && r.score);
const mainSleeps = (sleep) => scored(sleep?.records).filter((s) => !s.nap);

export function zone(recovery) {
  if (recovery >= 67) return { emoji: '🟢', name: 'grün', target: [14, 18], label: 'Ziel-Strain 14–18' };
  if (recovery >= 34) return { emoji: '🟡', name: 'gelb', target: [10, 14], label: 'Ziel-Strain 10–14' };
  return { emoji: '🔴', name: 'rot', target: [0, 10], label: 'Ziel-Strain unter 10' };
}

const SPORTS = {
  soccer: 'Fußball', weightlifting: 'Krafttraining', running: 'Laufen', cycling: 'Radfahren',
  activity: 'Aktivität', walking: 'Gehen', functional_fitness: 'Functional Fitness',
  swimming: 'Schwimmen', hiit: 'HIIT', yoga: 'Yoga', basketball: 'Basketball',
  powerlifting: 'Powerlifting', spin: 'Spinning', hiking: 'Wandern',
};
const sportName = (s) => SPORTS[s] || (s ? s.replace(/_/g, ' ') : 'Training');

// Heutige Recovery (oder null, wenn heute noch keine bewertet wurde)
export function todaysRecovery(recovery, now = new Date()) {
  const recs = scored(recovery?.records);
  const r = recs[0];
  if (!r) return null;
  return berlin(r.created_at).key === berlin(now).key ? r : null;
}

// ---------- Morgen-Briefing ----------
export function morningBriefing({ recovery, sleep, cycles }, now = new Date()) {
  const recs = scored(recovery?.records);
  const rec = todaysRecovery(recovery, now);
  if (!rec) {
    return {
      ready: false,
      title: '⏳ Noch keine Recovery für heute',
      body: 'WHOOP hat deine Nacht noch nicht ausgewertet. Band tragen und kurz die WHOOP-App öffnen, damit es synchronisiert.',
    };
  }
  const prev = recs.slice(1, 8);
  const s = rec.score;
  const z = zone(s.recovery_score);

  const avgRec = avg(prev.map((r) => r.score.recovery_score));
  const avgHrv = avg(prev.map((r) => r.score.hrv_rmssd_milli));
  const avgRhr = avg(prev.map((r) => r.score.resting_heart_rate));

  const mains = mainSleeps(sleep);
  const night = mains.find((x) => x.id === rec.sleep_id) || mains[0];
  const nightAsleep = night ? asleepMs(night) : null;
  const nightNeed = night ? needMs(night) : null;
  const prevNights = mains.filter((x) => x !== night).slice(0, 7);
  const avgAsleep = avg(prevNights.map(asleepMs));
  const perf = night?.score?.sleep_performance_percentage;
  const consistency = night?.score?.sleep_consistency_percentage;
  const deep = night?.score?.stage_summary?.total_slow_wave_sleep_time_milli;
  const rem = night?.score?.stage_summary?.total_rem_sleep_time_milli;

  const cyc = scored(cycles?.records);
  const idx = cyc.findIndex((c) => c.id === rec.cycle_id);
  const yesterday = idx >= 0 ? cyc[idx + 1] : cyc[1];
  const yStrain = yesterday?.score?.strain;

  const advice = {
    grün: 'Gute Basis für eine harte Einheit – Fußball oder schweres Krafttraining passen heute.',
    gelb: 'Moderat trainieren: Technik, lockeres Kraft- oder Ausdauertraining, nicht ans Limit.',
    rot: 'Heute Erholung: Spaziergang, Mobility oder frei. Kein hartes Training.',
  }[z.name];

  let tip;
  const deficit = nightNeed != null && nightAsleep != null ? nightNeed - nightAsleep : 0;
  if (deficit > 60 * MIN) {
    tip = `Dir fehlen ca. ${fmtDur(deficit)} Schlaf. Falls du heute ein Nickerchen brauchst: max. 30 Min und vor 15 Uhr – lange Nickerchen verschieben deinen Nachtschlaf.`;
  } else if (avgHrv && s.hrv_rmssd_milli < avgHrv * 0.85) {
    tip = 'HRV deutlich unter deinem Schnitt: Koffein nur bis ca. 14 Uhr und beim Lernen feste Pausen (50 Min Fokus, 10 Min Pause).';
  } else if (avgRhr && s.resting_heart_rate > avgRhr + 5) {
    tip = 'Ruhepuls erhöht: viel trinken und die Belastung heute bewusst dosieren.';
  } else if (consistency != null && consistency < 60) {
    tip = 'Deine Schlafzeiten schwanken stark. Geh heute ungefähr zur selben Zeit ins Bett wie gestern.';
  } else if (z.name === 'grün') {
    tip = 'Guter Tag für die schwierigsten Lernthemen – leg sie in den Vormittag.';
  } else {
    tip = 'Nutze den Vormittag für konzentrierte Lernblöcke, Koffein am besten bis ca. 14 Uhr.';
  }

  const metrics = [
    { label: 'Recovery', value: `${num(s.recovery_score)} %`, trend: trend(s.recovery_score, avgRec), avg: avgRec != null ? `${num(avgRec)} %` : null },
    { label: 'HRV', value: `${num(s.hrv_rmssd_milli)} ms`, trend: trend(s.hrv_rmssd_milli, avgHrv), avg: avgHrv != null ? `${num(avgHrv)} ms` : null },
    { label: 'Ruhepuls', value: `${num(s.resting_heart_rate)} bpm`, trend: trend(s.resting_heart_rate, avgRhr), avg: avgRhr != null ? `${num(avgRhr)} bpm` : null },
  ];
  if (nightAsleep != null) {
    metrics.push({ label: 'Schlaf', value: fmtDur(nightAsleep), trend: trend(nightAsleep, avgAsleep), avg: avgAsleep != null ? fmtDur(avgAsleep) : null });
  }
  if (perf != null) metrics.push({ label: 'Schlafleistung', value: `${num(perf)} %`, trend: '', avg: null });
  if (deep != null) metrics.push({ label: 'Tief / REM', value: `${fmtDur(deep)} / ${fmtDur(rem)}`, trend: '', avg: null });
  if (yStrain != null) metrics.push({ label: 'Strain gestern', value: num(yStrain, 1), trend: '', avg: null });

  const headline = `${z.emoji} Recovery ${num(s.recovery_score)} % – ${z.label}`;
  const hrvT = trend(s.hrv_rmssd_milli, avgHrv);
  const sleepT = trend(nightAsleep, avgAsleep);
  const body = [
    `HRV ${num(s.hrv_rmssd_milli)} ms ${hrvT}` + (nightAsleep != null ? ` · Schlaf ${fmtDur(nightAsleep)} ${sleepT}` : ''),
    advice,
    `Tipp: ${tip}`,
  ].join('\n');

  return { ready: true, type: 'morning', date: berlin(now).key, title: headline, body, headline, metrics, advice, tip, zone: z.name };
}

// ---------- Abend-Briefing ----------
export function eveningBriefing({ recovery, sleep, cycles, workouts }, now = new Date()) {
  const today = berlin(now);
  const rec = todaysRecovery(recovery, now);
  const cyc = scored(cycles?.records);
  const current = cyc[0];
  const strain = current?.score?.strain ?? null;

  const z = rec ? zone(rec.score.recovery_score) : null;
  let balance;
  if (strain == null) {
    balance = 'Noch kein Strain für heute.';
  } else if (!z) {
    balance = `Strain heute ${num(strain, 1)}.`;
  } else if (strain < z.target[0]) {
    balance = `Strain ${num(strain, 1)} – unter deinem Ziel (${z.target[0]}–${z.target[1]}). Ruhiger Tag.`;
  } else if (strain > z.target[1]) {
    balance = `Strain ${num(strain, 1)} – über deinem Ziel (${z.target[0]}–${z.target[1]}). Heute Nacht zählt jede Minute Schlaf.`;
  } else {
    balance = `Strain ${num(strain, 1)} – passt zu deiner Recovery (Ziel ${z.target[0]}–${z.target[1]}).`;
  }

  const todaysWorkouts = scored(workouts?.records).filter((w) => berlin(w.start).key === today.key);
  const workoutText = todaysWorkouts.length
    ? todaysWorkouts.map((w) => `${sportName(w.sport_name)} (${num(w.score.strain, 1)})`).join(', ')
    : null;

  const all = scored(sleep?.records);
  const naps = all.filter((s) => s.nap && berlin(s.end).key === today.key);
  const napAsleep = naps.reduce((a, s) => a + asleepMs(s), 0);

  // Schlafbedarf heute Nacht (Schätzung nach WHOOP-Bausteinen)
  const latest = all[0];
  const n = latest?.score?.sleep_needed;
  let need = null;
  if (n) {
    const strainExtra = strain != null && strain > 10 ? (strain - 10) * 4 * MIN : 0;
    need = n.baseline_milli + n.need_from_sleep_debt_milli + strainExtra - napAsleep;
    need = Math.max(need, n.baseline_milli * 0.85);
  }

  // Übliche Aufwachzeit für morgen (Wochentag vs. Wochenende)
  const tomorrow = berlin(new Date(now.getTime() + 24 * 60 * MIN));
  const mains = mainSleeps(sleep).slice(0, 21);
  const wakes = (pred) => mains.map((s) => berlin(s.end)).filter(pred).map((b) => b.minutes);
  let wake = median(wakes((b) => b.weekend === tomorrow.weekend));
  if (wake == null) wake = median(wakes(() => true));

  let bedtime = null;
  if (need != null && wake != null) bedtime = wake - need / MIN - 15;
  const bedClock = bedtime != null ? fmtClock(bedtime) : null;
  const bedDistance = bedtime != null ? (((bedtime - today.minutes) % 1440) + 1440) % 1440 : null;
  const late = bedDistance != null && bedDistance > 12 * 60; // Bettzeit liegt schon hinter uns

  const consistency = mainSleeps(sleep)[0]?.score?.sleep_consistency_percentage;
  let tip;
  if (late) {
    tip = 'Deine ideale Bettzeit ist schon vorbei – fahr jetzt direkt runter, Handy weg und Licht aus.';
  } else if (napAsleep > 60 * MIN) {
    tip = `Du hattest heute ${fmtDur(napAsleep)} Nickerchen. Trotzdem zur Bettzeit hinlegen, sonst verschiebt sich dein Rhythmus.`;
  } else if (strain != null && strain >= 14) {
    tip = 'Harter Tag: Zimmer kühl halten und den Bildschirm 30 Min vor dem Schlafen weglegen.';
  } else if (consistency != null && consistency < 60) {
    tip = 'Deine Schlafzeiten schwanken stark – feste Bettzeit ist heute der größte Hebel.';
  } else if (bedtime != null) {
    tip = `Licht dimmen und Handy ab ${fmtClock(bedtime - 30)} weglegen.`;
  } else {
    tip = 'Licht dimmen und Handy 30 Min vor dem Schlafen weglegen.';
  }

  const title = bedClock ? `🌙 Heute ins Bett: ${bedClock}` : '🌙 Dein Abend-Briefing';
  const lines = [balance];
  if (need != null) lines.push(`Schlafbedarf ca. ${fmtDur(need)}` + (wake != null ? `, Aufwachen ~${fmtClock(wake)}` : '') + '.');
  lines.push(`Tipp: ${tip}`);

  const metrics = [];
  if (strain != null) metrics.push({ label: 'Strain heute', value: num(strain, 1), trend: '', avg: null });
  if (rec) metrics.push({ label: 'Recovery', value: `${num(rec.score.recovery_score)} %`, trend: '', avg: null });
  if (workoutText) metrics.push({ label: 'Training', value: workoutText, trend: '', avg: null });
  if (napAsleep > 0) metrics.push({ label: 'Nickerchen', value: fmtDur(napAsleep), trend: '', avg: null });
  if (need != null) metrics.push({ label: 'Schlafbedarf', value: `ca. ${fmtDur(need)}`, trend: '', avg: null });
  if (wake != null) metrics.push({ label: 'Aufwachen (üblich)', value: fmtClock(wake), trend: '', avg: null });

  return {
    ready: true, type: 'evening', date: today.key, title, body: lines.join('\n'),
    headline: title, metrics, advice: balance, tip, bedtime: bedClock,
  };
}

// ---------- Verlauf für das Dashboard ----------
export function history({ recovery, sleep, cycles }) {
  const recs = scored(recovery?.records).slice(0, 14).reverse();
  const mains = mainSleeps(sleep);
  const cyc = scored(cycles?.records);
  return recs.map((r) => {
    const night = mains.find((s) => s.id === r.sleep_id);
    const c = cyc.find((x) => x.id === r.cycle_id);
    return {
      date: berlin(r.created_at).key,
      recovery: r.score.recovery_score,
      hrv: Math.round(r.score.hrv_rmssd_milli),
      rhr: r.score.resting_heart_rate,
      sleepH: night ? +(asleepMs(night) / 3600000).toFixed(2) : null,
      needH: night && needMs(night) != null ? +(needMs(night) / 3600000).toFixed(2) : null,
      strain: c ? +c.score.strain.toFixed(1) : null,
    };
  });
}
