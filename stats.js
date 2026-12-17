const DATA_URL = 'https://raw.githubusercontent.com/Joycelyn-Chen/joycelyn-chen.github.io/stats-data/visitors.json';
const CONTINENTS = {
  Africa: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU YT MA MZ NA NE NG RE RW SH ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW',
  Asia: 'AF AM AZ BH BD BT BN KH CN CY GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE',
  Europe: 'AX AL AD AT BY BE BA BG HR CZ DK EE FO FI FR DE GI GR GG VA HU IS IE IM IT JE XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SJ SE CH UA GB',
  'North America': 'AI AG AW BS BB BZ BM BQ CA KY CR CU CW DM DO SV GL GD GP GT HT HN JM MQ MX MS NI PA PR BL KN LC MF PM VC SX TT TC US VG VI',
  'South America': 'AR BO BR CL CO EC FK GF GY PY PE SR UY VE',
  Oceania: 'AS AU CK FJ PF GU KI MH FM NR NC NZ NU NF MP PW PG PN WS SB TK TO TV VU WF',
  Antarctica: 'AQ BV GS HM TF',
};
const demo = new URLSearchParams(location.search).has('demo');
const $ = (id) => document.getElementById(id);
let data, range = 'all', mapReady = false;

const continentOf = (code) =>
  Object.keys(CONTINENTS).find((k) => CONTINENTS[k].split(' ').includes(code)) || 'Unknown';

function bars(list, rows, total) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  list.replaceChildren(...rows.map((r) => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = r.name;
    const track = document.createElement('span');
    track.className = 'track';
    const fill = document.createElement('i');
    fill.style.width = `${(r.count / max) * 100}%`;
    track.append(fill);
    const value = document.createElement('b');
    value.textContent = `${r.count.toLocaleString()} (${Math.round((r.count / total) * 100)}%)`;
    li.append(label, track, value);
    return li;
  }));
}

function drawMap(rows) {
  if (!mapReady) return;
  const style = getComputedStyle(document.documentElement);
  const color = (name) => style.getPropertyValue(name).trim();
  const table = google.visualization.arrayToDataTable(
    [['Country', 'Visits'], ...rows.filter((r) => r.code).map((r) => [{ v: r.code, f: r.name }, r.count])]);
  new google.visualization.GeoChart($('map')).draw(table, {
    backgroundColor: 'transparent',
    datalessRegionColor: color('--line'),
    colorAxis: { minValue: 0, colors: [color('--map-low'), color('--map-high')] },
  });
}

function render() {
  const rows = [...(data.ranges[range] || [])]
    .map((r) => ({ ...r, code: r.code.slice(0, 2), name: r.name || 'Unknown' }))
    .sort((a, b) => b.count - a.count);
  const total = rows.reduce((n, r) => n + r.count, 0);
  const byContinent = {};
  rows.forEach((r) => {
    const k = continentOf(r.code);
    byContinent[k] = (byContinent[k] || 0) + r.count;
  });
  const continents = Object.entries(byContinent).map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
  $('total').textContent = total.toLocaleString();
  $('countries').textContent = rows.filter((r) => r.code).length;
  $('continents').textContent = continents.filter((c) => c.name !== 'Unknown').length;
  bars($('by-continent'), continents, total || 1);
  bars($('by-country'), rows, total || 1);
  drawMap(rows);
}

function sample() {
  const rows = [['TW', 'Taiwan', 120], ['US', 'United States', 64], ['CA', 'Canada', 31], ['KR', 'South Korea', 18],
    ['AU', 'Australia', 14], ['DE', 'Germany', 9], ['BR', 'Brazil', 3], ['EG', 'Egypt', 2]]
    .map(([code, name, count]) => ({ code, name, count }));
  return { updated: new Date().toISOString(), ranges: { all: rows, '30d': rows.slice(0, 5), '7d': rows.slice(0, 3) } };
}

(demo ? Promise.resolve(sample()) : fetch(DATA_URL, { cache: 'no-cache' }).then((r) => {
  if (!r.ok) throw new Error(r.status);
  return r.json();
})).then((json) => {
  data = json;
  $('status').textContent = (demo ? 'SAMPLE DATA, not real visitors. ' : '') +
    `Last updated ${new Date(data.updated).toLocaleString()}.`;
  $('dashboard').hidden = false;
  render();
  if (window.google) {
    google.charts.load('current', { packages: ['geochart'] });
    google.charts.setOnLoadCallback(() => { mapReady = true; render(); });
  }
}).catch(() => { $('status').textContent = 'No statistics yet. They appear after the first daily update.'; });

document.querySelectorAll('[data-range]').forEach((button) => button.addEventListener('click', () => {
  range = button.dataset.range;
  document.querySelectorAll('[data-range]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  render();
}));
$('theme-toggle').addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  if (data) render();
});
