// Testet die Briefings mit echten WHOOP-Werten (kompakt aus der API übernommen).
import { morningBriefing, eveningBriefing, history } from '../lib/briefing.mjs';

const S = (o) => ({ score_state: 'SCORED', ...o });
const rec = (cycle_id, sleep_id, created_at, r, rhr, hrv) =>
  S({ cycle_id, sleep_id, created_at, score: { recovery_score: r, resting_heart_rate: rhr, hrv_rmssd_milli: hrv } });
const recovery = { records: [
  rec(2003427041, 's1203', '2026-12-03T04:59:55Z', 64, 60, 104.5),
  rec(2000738035, 's1202', '2026-12-02T04:48:21Z', 18, 72, 49.4),
  rec(1998192239, 's1201', '2026-12-01T05:26:50Z', 65, 57, 107.4),
  rec(1995410779, 's1130', '2026-11-30T04:55:17Z', 41, 63, 89.0),
  rec(1993340680, 's1129', '2026-11-29T08:44:17Z', 65, 59, 107.8),
  rec(1990624379, 's1128', '2026-11-28T07:42:30Z', 90, 58, 120.5),
  rec(1987632691, 's1127', '2026-11-27T04:50:37Z', 88, 54, 132.9),
  rec(1985084416, 's1126', '2026-11-26T04:59:05Z', 85, 60, 123.7),
  rec(1983064228, 's1125', '2026-11-25T08:08:03Z', 51, 64, 81.1),
  rec(1980487264, 's1124', '2026-11-24T08:36:12Z', 45, 64, 74.3),
  rec(1977228081, 's1123', '2026-11-23T05:09:25Z', 60, 55, 126.0),
]};
const sl = (id, nap, start, end, bed, awake, light, deep, rem, base, debt, str, napn, perf, cons) => S({
  id, nap, start, end, score: {
    stage_summary: { total_in_bed_time_milli: bed, total_awake_time_milli: awake, total_no_data_time_milli: 0,
      total_light_sleep_time_milli: light, total_slow_wave_sleep_time_milli: deep, total_rem_sleep_time_milli: rem },
    sleep_needed: { baseline_milli: base, need_from_sleep_debt_milli: debt, need_from_recent_strain_milli: str, need_from_recent_nap_milli: napn },
    sleep_performance_percentage: perf, sleep_consistency_percentage: cons },
});
const sleep = { records: [
  sl('n1203', true, '2026-12-03T07:21:39Z', '2026-12-03T10:16:40Z', 10500380, 510990, 4976120, 4263170, 750100, 28702416, 4435535, 49613, 0, 23, 39),
  sl('s1203', false, '2026-12-02T22:47:08Z', '2026-12-03T04:50:08Z', 21780620, 810050, 7791300, 7809120, 5370150, 28702910, 7668000, 207581, -8708200, 78, 58),
  sl('n1202', true, '2026-12-02T11:28:06Z', '2026-12-02T14:00:49Z', 9163190, 454990, 2643070, 2522020, 3543110, 28702910, 7668000, 159557, 0, 18, 52),
  sl('s1202', false, '2026-12-01T22:16:35Z', '2026-12-02T04:40:36Z', 23040670, 1591030, 7629340, 8409110, 5411190, 28703404, 7668000, 658500, 0, 65, 72),
  sl('s1201', false, '2026-11-30T22:36:25Z', '2026-12-01T05:19:25Z', 24180540, 1352140, 8474120, 7327170, 7027110, 28703898, 6735329, 430157, 0, 75, 66),
  sl('s1130', false, '2026-11-29T22:23:23Z', '2026-11-30T04:41:59Z', 22716230, 1637000, 9818780, 6187190, 5073260, 28704392, 5057301, 788196, 0, 71, 60),
  sl('s1129', false, '2026-11-29T00:16:33Z', '2026-11-29T08:16:19Z', 28785880, 930040, 11129450, 6607130, 10119260, 28704392, 6244608, 773752, 0, 80, 64),
  sl('s1128', false, '2026-11-28T00:09:13Z', '2026-11-28T08:17:38Z', 29304540, 2372040, 11048050, 6425150, 9459300, 28704886, 7668000, 273448, 0, 76, 52),
  sl('s1127', false, '2026-11-26T21:44:51Z', '2026-11-27T04:30:22Z', 24330740, 1650080, 7459150, 9459280, 5762230, 28705875, 7668000, 202792, 0, 71, 55),
  sl('s1126', false, '2026-11-25T22:17:06Z', '2026-11-26T04:43:06Z', 23159550, 2130050, 9650130, 3514060, 7865310, 28706370, 6019455, 577251, 0, 69, 53),
  sl('s1125', false, '2026-11-24T23:31:48Z', '2026-11-25T07:54:59Z', 30190650, 2050000, 12222250, 6486190, 9432210, 28706864, 4848121, 3949261, 0, 79, 63),
  sl('s1124', false, '2026-11-24T00:40:17Z', '2026-11-24T08:26:18Z', 27961010, 1231990, 9132430, 9339220, 8257370, 28706864, 7668000, 3031758, -5136080, 76, 50),
]};
const cyc = (id, strain) => S({ id, score: { strain } });
const cycles = { records: [
  cyc(2003427041, 4.09), cyc(2000738035, 5.28), cyc(1998192239, 9.60), cyc(1995410779, 7.96),
  cyc(1993340680, 10.31), cyc(1990624379, 10.23), cyc(1987632691, 6.28), cyc(1985084416, 5.19),
  cyc(1983064228, 9.08), cyc(1980487264, 19.09), cyc(1977228081, 16.94),
]};
const workouts = { records: [
  S({ start: '2026-11-30T16:51:00Z', sport_name: 'soccer', score: { strain: 4.85 } }),
  S({ start: '2026-11-28T11:13:00Z', sport_name: 'weightlifting', score: { strain: 8.61 } }),
]};

const d = { recovery, sleep, cycles, workouts };
const show = (b) => console.log(`\n=== ${b.title}\n${b.body}\n`, b.metrics?.map((m) => `  ${m.label}: ${m.value} ${m.trend}${m.avg ? ` (Ø ${m.avg})` : ''}`).join('\n') || '');

show(morningBriefing(d, new Date('2026-12-03T05:15:00Z')));
show(eveningBriefing(d, new Date('2026-12-03T20:17:00Z')));
console.log('\n=== Noch vor dem Aufwachen (Folgetag 05:00):');
show(morningBriefing(d, new Date('2026-12-04T04:00:00Z')));
console.log('\nVerlauf:', history(d).slice(-3));
