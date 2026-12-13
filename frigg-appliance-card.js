/*
 * Frigg Appliance Card – household appliances for Home Assistant
 * Fridge & freezer temperatures, washer / dryer / dishwasher cycles,
 * cycle-end detection, energy & cost, temperature alarms, daily chart.
 * MIT © muhkuh666 – https://github.com/muhkuh666/Frigg-Appliance-Card
 */
const FRIGG_VERSION = "1.6.0";

/* Farbschemata der Kartenfamilie: auto = HA-Theme, sonst fest nur für diese Karte */
const FRIGG_FAMILY = {
  gold: ["radial-gradient(120% 70% at 50% 0%,#3a2410 0%,#1d140c 45%,#120d09 100%)", "#1d140c", "#fff4dc", "rgba(255,236,200,.62)", "rgba(255,200,120,.14)", "#2a1d12", "rgba(255,185,56,.18)", true, "--primary-color:#ffb938;--accent-color:#ff7a2f;"],
  aurora: ["radial-gradient(120% 70% at 50% 0%,#0d3433 0%,#0a1a22 50%,#070d14 100%)", "#0a1a22", "#e6fff8", "rgba(200,255,240,.6)", "rgba(120,255,220,.13)", "#10262b", "rgba(62,230,176,.2)", true, "--primary-color:#3ee6b0;--accent-color:#3a8dff;"],
  ember: ["radial-gradient(120% 70% at 50% 0%,#40120b 0%,#1e0b08 48%,#100706 100%)", "#1e0b08", "#ffece4", "rgba(255,220,205,.6)", "rgba(255,120,90,.14)", "#2c120d", "rgba(255,90,54,.2)", true, "--primary-color:#ff5a36;--accent-color:#c2183a;"],
  inferno: ["radial-gradient(120% 70% at 50% 0%,#3d0a18 0%,#1a040b 48%,#100206 100%)", "#1a040b", "#ffe8ee", "rgba(255,210,222,.6)", "rgba(255,90,120,.14)", "#2a0812", "rgba(255,45,85,.2)", true, "--primary-color:#ff2d55;--accent-color:#ff9f0a;"],
  muspel: ["radial-gradient(120% 70% at 50% 0%,#33220a 0%,#170f05 48%,#0b0702 100%)", "#170f05", "#fff4dc", "rgba(255,236,200,.6)", "rgba(255,180,60,.14)", "#261a0b", "rgba(255,122,0,.2)", true, "--primary-color:#ff7a00;--accent-color:#ffd60a;"],
  frost: ["linear-gradient(180deg,#ffffff 0%,#eef5fb 55%,#e3edf6 100%)", "#f4f8fc", "#1b2a38", "rgba(27,42,56,.62)", "rgba(30,80,140,.12)", "#e6eef6", "rgba(47,155,255,.2)", false, "--primary-color:#2f9bff;--accent-color:#6a5cff;"],
  glacier: ["radial-gradient(120% 70% at 50% 0%,#0c2d47 0%,#06192a 48%,#020a12 100%)", "#06192a", "#e6f6ff", "rgba(200,235,255,.6)", "rgba(80,190,255,.14)", "#0c2438", "rgba(79,195,247,.2)", true, "--primary-color:#4fc3f7;--accent-color:#b3e5fc;"],
  midnight: ["#15171c", "#15171c", "#e8eaf0", "rgba(232,234,240,.55)", "rgba(255,255,255,.08)", "#1f2229", "rgba(255,255,255,.06)", true, "--primary-color:#f5c542;--accent-color:#e0a92a;"],
  dark: ["#1c2026", "#1c2026", "#e6e8eb", "#9aa3ad", "rgba(255,255,255,.12)", "#262b33", "rgba(255,255,255,.06)", true, ""],
  light: ["#ffffff", "#ffffff", "#1d2229", "#6b7480", "rgba(0,0,0,.1)", "#eef0f3", "rgba(0,0,0,.08)", false, ""],
};
const FRIGG_THEME_OPTS = [
  ["auto", "Automatisch (HA-Theme)", "Automatic (HA theme)"],
  ["light", "Hell", "Light"],
  ["dark", "Dunkel", "Dark"],
  ["gold", "Gold", "Gold"],
  ["aurora", "Nordlicht", "Aurora"],
  ["ember", "Glut", "Ember"],
  ["inferno", "Inferno", "Inferno"],
  ["muspel", "Muspelheim", "Muspelheim"],
  ["frost", "Frost (hell)", "Frost (light)"],
  ["glacier", "Frost (blau)", "Frost (blue)"],
  ["midnight", "Midnight (schlicht)", "Midnight (minimal)"]
];
function friggThemeOpts(de) {
  return FRIGG_THEME_OPTS.map(([value, d, e]) => ({ value, label: de ? d : e }));
}
function friggThemeCss(t) {
  const p = FRIGG_FAMILY[t];
  if (!p) return "";
  const [bg, card, fg, mut, line, sec, border, dark, acc] = p;
  return `:host{--primary-text-color:${fg};--secondary-text-color:${mut};--card-background-color:${card};--ha-card-background:${card};--divider-color:${line};--secondary-background-color:${sec};${acc}color-scheme:${dark ? "dark" : "light"}}
      ha-card{background:${bg} !important;color:${fg};border:1px solid ${border}}`;
}


const TYPES = {
  washer: { icon: "mdi:washing-machine", color: "#29b6f6", kind: "cycle", max_power: 2300, run_threshold: 5, finish_delay: 5, min_run: 3, done_hold: 120 },
  dryer: { icon: "mdi:tumble-dryer", color: "#ffa726", kind: "cycle", max_power: 2800, run_threshold: 5, finish_delay: 5, min_run: 3, done_hold: 120 },
  dishwasher: { icon: "mdi:dishwasher", color: "#26a69a", kind: "cycle", max_power: 2200, run_threshold: 5, finish_delay: 10, min_run: 5, done_hold: 120 },
  fridge: { icon: "mdi:fridge-outline", color: "#4fc3f7", kind: "cool", max_power: 400, run_threshold: 15, temp_min: 0, temp_max: 8, alarm_delay: 15, door_delay: 2, spoil_temp: 7, thaw_temp: 4, spoil_hours: 2 },
  freezer: { icon: "mdi:snowflake", color: "#7986cb", kind: "cool", max_power: 400, run_threshold: 15, temp_min: -35, temp_max: -15, alarm_delay: 20, door_delay: 2, spoil_temp: 7, thaw_temp: 4, spoil_hours: 2 },
  fridge_freezer: { icon: "mdi:fridge", color: "#4dd0e1", kind: "cool", max_power: 700, run_threshold: 15, temp_min: 0, temp_max: 8, temp2_min: -35, temp2_max: -15, alarm_delay: 15, door_delay: 2, spoil_temp: 7, thaw_temp: 4, spoil_hours: 2 },
  dehumidifier: { icon: "mdi:air-humidifier", color: "#5c9dff", kind: "dry", max_power: 600, run_threshold: 20, hum_min: 45, hum_max: 60, hum_step: 5 },
  generic: { icon: "mdi:power-plug", color: "#ab47bc", kind: "cycle", max_power: 2000, run_threshold: 5, finish_delay: 2, min_run: 1, done_hold: 60 },
};
const TYPE_NAMES = {
  washer: ["Waschmaschine", "Washing machine"], dryer: ["Trockner", "Dryer"], dishwasher: ["Geschirrspüler", "Dishwasher"],
  fridge: ["Kühlschrank", "Fridge"], freezer: ["Gefrierschrank", "Freezer"], fridge_freezer: ["Kühl-/Gefrierkombi", "Fridge-freezer"],
  dehumidifier: ["Luftentfeuchter", "Dehumidifier"],
  generic: ["Sonstiges Gerät", "Other appliance"],
};
const isCool = (t) => (TYPES[t] || TYPES.generic).kind === "cool";

const TXT = {
  running: ["Läuft", "Running"], pause: ["Pause", "Paused"], done: ["Fertig", "Done"], standby: ["Standby", "Standby"],
  off: ["Aus", "Off"], offline: ["Offline", "Offline"], cooling: ["Kühlt", "Cooling"], resting: ["Ruht", "Idle"],
  door_open: ["Tür offen", "Door open"], too_warm: ["zu warm", "too warm"], too_cold: ["zu kalt", "too cold"],
  power: ["Leistung", "Power"], current: ["Strom", "Current"], today: ["Heute", "Today"], run: ["Programm", "Cycle"],
  last_run: ["Letzter Lauf", "Last cycle"], runs_today: ["Läufe heute", "Cycles today"], avg: ["Ø", "avg."],
  compressor: ["Kompressor", "Compressor"], cycles: ["Takte heute", "Cycles today"], duty: ["Laufanteil", "Duty cycle"],
  year: ["Hochrechnung", "Projection"], now: ["jetzt", "now"], dismiss: ["Tippen zum Quittieren", "Tap to dismiss"],
  none: ["Noch keine Geräte – im Editor hinzufügen.", "No appliances yet – add them in the editor."],
  title: ["Hausgeräte", "Appliances"], n_running: ["laufen", "running"], n_running1: ["läuft", "running"],
  n_done: ["fertig", "done"], n_alarm: ["Alarm", "alarm"], since: ["seit", "since"], door: ["Tür", "Door"],
  per_year: ["/Jahr", "/year"], run_energy: ["Verbrauch", "Consumption"],
  shelf: ["Haltbarkeit", "Shelf life"], check: ["prüfen", "check"],
  sh_opt: ["Optimal", "Optimal"], sh_good: ["Gut", "Good"], sh_cold: ["Zu kalt", "Too cold"], sh_short: ["Verkürzt", "Shortened"],
  sh_crit_f: ["Verderbliches prüfen", "Check perishables"], sh_shortok: ["Kurzfristig ok", "OK short-term"],
  sh_thawrisk: ["Antauen möglich", "May be thawing"], sh_thawing: ["Taut an", "Thawing"], sh_thawed: ["Aufgetaut", "Thawed"],
  sh_crit_z: ["Aufgetaut – prüfen", "Thawed – check food"],
  d_opt_f: ["Haltbar bis MHD", "Keeps until best-before date"],
  d_good_f: ["MHD gilt bis 7 °C · Empfindliches (Hack, Fisch) kälter", "Best-before valid up to 7 °C · keep mince & fish colder"],
  d_cold_f: ["Salat & Gemüse können erfrieren", "Salad & vegetables may freeze"],
  d_opt_z: ["Haltbar bis MHD (bezogen auf −18 °C)", "Keeps until best-before (based on −18 °C)"],
  d_short_z: ["MHD gilt für −18 °C · Qualität sinkt langsam", "Best-before assumes −18 °C · quality slowly drops"],
  d_risk_z: ["Nur kurz lagern · Ware prüfen", "Short storage only · check food"],
  d_thaw_z: ["Mit Eiskristallen oder ≤ 4 °C wieder einfrierbar", "Refreezable if ice crystals remain or ≤ 4 °C"],
  d_crit_f: ["Fleisch, Fisch, Milch, Eier, Reste", "Meat, fish, dairy, eggs, leftovers"],
  d_crit_z: ["Nicht wieder einfrieren, Verderbliches entsorgen", "Don't refreeze, discard perishables"],
  drying: ["Entfeuchtet", "Drying"], reached: ["Ziel erreicht", "Target reached"], tank_full: ["Tank voll – leeren", "Tank full – empty it"],
  humidity: ["Luftfeuchte", "Humidity"], target: ["Ziel", "Target"], runtime: ["Laufzeit heute", "Runtime today"], fan: ["Lüfter", "Fan"],
  mode: ["Modus", "Mode"], status: ["Status", "Status"], tank: ["Tank", "Tank"], tank_ok: ["ok", "ok"], tank_f: ["voll", "full"],
  too_humid: ["zu feucht", "too humid"], dry_ok: ["im Ziel", "on target"], too_dry: ["trocken", "dry"],
  year_e: ["Dieses Jahr", "This year"], counter: ["Aktivierungen", "Activations"], ambient: ["Umgebung", "Ambient"],
  off_q: ["Aus?", "Off?"], open: ["offen", "open"], closed: ["zu", "closed"], on: ["an", "on"], off_s: ["aus", "off"],
  over: ["über", "above"], left: ["noch", "still"], until_crit: ["bis kritisch", "until critical"], peak: ["max", "max"], ended: ["fertig um", "finished"], est: ["Rest ≈", "left ≈"],
};

const COL = { ok: "#43a047", warn: "#fb8c00", alarm: "#e53935", done: "#66bb6a", pause: "#ffb300", muted: "var(--secondary-text-color)" };
const A0 = 150, SWEEP = 240;

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const BAD = ["unavailable", "unknown", "", undefined, null];

function parsePt(e) {
  let t;
  if (e.lu != null) t = e.lu * 1000;
  else if (e.lc != null) t = e.lc * 1000;
  else t = Date.parse(e.last_updated || e.last_changed);
  const raw = e.s !== undefined ? e.s : e.state;
  return { t, v: parseFloat(raw), raw };
}

/** kWh from a step-held power series (W) between from and to */
function integrate(pts, from, to) {
  let e = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = i + 1 < pts.length ? pts[i + 1].t : to;
    const s = Math.max(a.t, from), en = Math.min(b, to);
    if (en > s && isFinite(a.v) && a.v > 0) e += a.v * (en - s);
  }
  return e / 3.6e9;
}

/** consumption of a total_increasing counter since `from` (handles resets) */
function deltaSince(pts, from) {
  let prev = null, sum = 0;
  for (const p of pts) {
    if (!isFinite(p.v)) continue;
    if (p.t <= from) { prev = p.v; continue; }
    if (prev == null) { prev = p.v; continue; }
    const d = p.v - prev;
    sum += d >= 0 ? d : p.v;
    prev = p.v;
  }
  return sum;
}

/** on-segments where value > thr; segments separated by <= gap ms are merged */
function segments(pts, thr, gap) {
  const raw = [];
  let cur = null;
  for (const p of pts) {
    const on = isFinite(p.v) && p.v > thr;
    if (on && !cur) cur = { start: p.t, end: null };
    else if (!on && cur) { cur.end = p.t; raw.push(cur); cur = null; }
  }
  if (cur) raw.push(cur);
  const out = [];
  for (const s of raw) {
    const last = out[out.length - 1];
    if (gap > 0 && last && last.end != null && s.start - last.end <= gap) last.end = s.end;
    else out.push({ ...s });
  }
  return out;
}

function buckets(pts, from, to, n, mode) {
  const out = new Array(n).fill(NaN);
  const w = (to - from) / n;
  let i = 0, held = NaN;
  while (i < pts.length && pts[i].t <= from) { held = pts[i].v; i++; }
  for (let b = 0; b < n; b++) {
    const end = from + (b + 1) * w;
    let val = held;
    while (i < pts.length && pts[i].t < end) {
      const v = pts[i].v;
      if (mode === "max") val = isFinite(val) ? (isFinite(v) ? Math.max(val, v) : val) : v;
      else val = v;
      held = v;
      i++;
    }
    out[b] = val;
  }
  return out;
}

function polar(cx, cy, r, a) { const rad = (a * Math.PI) / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]; }
function arc(cx, cy, r, a0, a1) {
  if (a1 - a0 < 0.05) return "";
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/* ---------- card ---------- */
class FriggApplianceCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hist = {};
    this._histT = 0;
    this._histVer = 0;
    this._cfgVer = 0;
    this._dismissVer = 0;
    this._uid = "fr" + Math.random().toString(36).slice(2, 8);
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
  }

  static getConfigElement() { return document.createElement("frigg-appliance-card-editor"); }

  static getStubConfig(hass) {
    const S = hass?.states || {}, E = hass?.entities || {};
    const fn = (id) => String(S[id]?.attributes?.friendly_name || id);
    const unit = (id) => S[id]?.attributes?.unit_of_measurement;
    const sensors = Object.keys(S).filter((id) => id.startsWith("sensor."));
    const typeOf = (n) => {
      const kuehl = /k(ü|ue)hl|fridge/i.test(n), gefr = /gefrier|freezer/i.test(n);
      if (kuehl && gefr) return "fridge_freezer";
      if (/sp(ü|ue)l|dishwasher/i.test(n)) return "dishwasher";
      if (/trockner|dryer/i.test(n)) return "dryer";
      if (/wasch|washer|washing/i.test(n)) return "washer";
      if (gefr) return "freezer";
      if (kuehl) return "fridge";
      return null;
    };
    const temps = sensors.filter((id) => S[id].attributes.device_class === "temperature" || unit(id) === "°C");
    const findTemp = (re, not) => temps.find((id) => re.test(fn(id)) && !(not && not.test(fn(id))));
    const seen = new Set(), apps = [];
    for (const id of sensors.filter((i) => unit(i) === "W")) {
      const t = typeOf(fn(id));
      if (!t) continue;
      const dev = E[id]?.device_id || id;
      if (seen.has(dev)) continue;
      seen.add(dev);
      const sib = (u) => sensors.find((s) => s !== id && E[s]?.device_id && E[s].device_id === E[id]?.device_id && u.includes(unit(s)));
      const a = { name: fn(id).replace(/\s*(leistung|power|aktuell|current)\b.*$/i, "").trim() || fn(id), type: t, power: id };
      const cur = sib(["A"]), en = sib(["kWh", "Wh"]);
      if (cur) a.current = cur;
      if (en) a.energy = en;
      if (t === "fridge") { const x = findTemp(/k(ü|ue)hl|fridge/i, /gefrier|freezer/i); if (x) a.temperature = x; }
      if (t === "freezer") { const x = findTemp(/gefrier|freezer/i); if (x) a.temperature = x; }
      if (t === "fridge_freezer") {
        const x = findTemp(/k(ü|ue)hl|fridge/i, /gefrier|freezer/i), y = findTemp(/gefrier|freezer/i);
        if (x) a.temperature = x;
        if (y) a.temperature_2 = y;
      }
      apps.push(a);
      if (apps.length >= 6) break;
    }
    for (const id of Object.keys(S).filter((i) => i.startsWith("humidifier."))) {
      const at = S[id].attributes || {};
      if (at.device_class && at.device_class !== "dehumidifier" && !/entfeucht|dehumid/i.test(fn(id))) continue;
      if (apps.length >= 8) break;
      const dev = E[id]?.device_id;
      const sib = (pred) => Object.keys(S).find((s) => s !== id && dev && E[s]?.device_id === dev && pred(s));
      const a = { name: fn(id), type: "dehumidifier", humidifier: id };
      const pw = sib((s) => s.startsWith("sensor.") && unit(s) === "W"); if (pw) a.power = pw;
      const hu = sib((s) => s.startsWith("sensor.") && S[s].attributes.device_class === "humidity"); if (hu) a.humidity = hu;
      const fa = sib((s) => s.startsWith("fan.")); if (fa) a.fan = fa;
      const tk = sib((s) => s.startsWith("binary_sensor.") && /tank/i.test(s)); if (tk) a.tank = tk;
      apps.push(a);
    }
    return { title: (hass?.language || "de").startsWith("de") ? "Hausgeräte" : "Appliances", price: 0.32, appliances: apps };
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = { ...config, appliances: Array.isArray(config.appliances) ? config.appliances.filter(Boolean) : [] };
    this._histT = 0;
    this._cfgVer++;
    this._maybeFetch();
    this._schedule();
  }

  set hass(h) {
    this._hass = h;
    this._maybeFetch();
    this._schedule();
  }

  connectedCallback() {
    clearInterval(this._timer);
    this._timer = setInterval(() => { this._maybeFetch(); this._schedule(); }, 20000);
  }
  disconnectedCallback() { clearInterval(this._timer); }

  getCardSize() { return 1 + (this._config?.appliances?.length || 1) * 3; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }

  _lang() { const l = this._hass?.locale?.language || this._hass?.language || "de"; return l.startsWith("de") ? "de" : "en"; }
  _loc() { return this._hass?.locale?.language || this._hass?.language || "de"; }
  _t(k) { const o = TXT[k]; return o ? o[this._lang() === "de" ? 0 : 1] : k; }
  _hours() { const h = Number(this._config?.history_hours) || 24; return Math.min(Math.max(h, 2), 168); }
  _cfg(a) {
    const base = TYPES[a.type] || TYPES.generic;
    const out = { ...base };
    for (const [k, v] of Object.entries(a)) if (v !== undefined && v !== null && v !== "") out[k] = v;
    return out;
  }
  _ids() {
    const s = new Set();
    for (const a of this._apps())
      for (const k of ["power", "current", "energy", "temperature", "temperature_2", "door", "humidity"]) if (a[k]) s.add(a[k]);
    return [...s];
  }
  /** appliances with current / voltage / ambient filled in from the power sensor's device */
  _apps() {
    const list = this._config?.appliances || [];
    const E = this._hass?.entities, S = this._hass?.states;
    if (!E || !S || this._config.auto_detect === false) return list;
    if (this._appsCache && this._appsCache.E === E && this._appsCache.list === list && this._appsCache.n === Object.keys(S).length) return this._appsCache.out;
    const byDev = {};
    for (const [id, e] of Object.entries(E)) if (e?.device_id && id.startsWith("sensor.")) (byDev[e.device_id] ||= []).push(id);
    const out = list.map((a) => {
      if (!a.power || a.auto_detect === false) return a;
      const dev = E[a.power]?.device_id;
      const sib = (dev && byDev[dev] || []).filter((id) => id !== a.power && S[id] && !E[id]?.hidden && !E[id]?.disabled_by);
      const find = (pred) => sib.find((id) => pred(S[id].attributes || {}, id));
      const r = { ...a };
      if (!r.current) { const x = find((at) => at.unit_of_measurement === "A" || at.device_class === "current"); if (x) r.current = x; }
      if (!r.voltage) { const x = find((at) => at.unit_of_measurement === "V" || at.device_class === "voltage"); if (x) r.voltage = x; }
      const probes = [a.temperature, a.temperature_2, a.humidity];
      if (!r.ambient) { const x = find((at, id) => (at.device_class === "temperature" || at.unit_of_measurement === "°C") && !probes.includes(id)); if (x) r.ambient = x; }
      return r;
    });
    this._appsCache = { E, list, n: Object.keys(S).length, out };
    return out;
  }

  _ent(x) { return typeof x === "string" ? { entity: x } : x && x.entity ? x : null; }
  _sigIds() {
    const s = new Set(this._ids());
    for (const a of this._apps()) {
      for (const k of ["voltage", "ambient", "switch", "counter", "energy_year", "humidifier", "fan", "tank", "status_entity"]) if (a[k]) s.add(a[k]);
      for (const x of a.toggles || []) { const e = this._ent(x); if (e) s.add(e.entity); }
      for (const x of a.extra_entities || []) { const e = this._ent(x); if (e) s.add(e.entity); }
    }
    for (const x of this._config?.header_entities || []) { const e = this._ent(x); if (e) s.add(e.entity); }
    return [...s];
  }

  async _maybeFetch() {
    if (!this._hass || !this._config || this._fetching) return;
    const now = Date.now();
    if (now - this._histT < 60000) return;
    const ids = this._ids().filter((id) => this._hass.states[id]);
    if (!ids.length) return;
    this._fetching = true;
    const start = Math.min(startOfDay(now), now - this._hours() * 3600e3);
    try {
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(start).toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const h = {};
      for (const id of ids) h[id] = (res?.[id] || []).map(parsePt).filter((p) => isFinite(p.t)).sort((a, b) => a.t - b.t);
      this._hist = h;
      this._histStart = start;
      this._histVer++;
    } catch (e) {
      console.warn("Frigg Appliance Card: history unavailable", e);
    } finally {
      this._histT = Date.now();
      this._fetching = false;
      this._schedule();
    }
  }

  _series(id) {
    if (!id) return [];
    const pts = (this._hist[id] || []).slice();
    const st = this._hass?.states?.[id];
    if (st) {
      const t = Date.parse(st.last_updated || st.last_changed);
      const last = pts[pts.length - 1];
      if (!last || t > last.t) pts.push({ t, v: parseFloat(st.state), raw: st.state });
      else if (last.raw !== st.state) pts.push({ t: last.t + 1, v: parseFloat(st.state), raw: st.state });
    }
    return pts;
  }

  _price() {
    const c = this._config, pe = c.price_entity && this._hass?.states?.[c.price_entity];
    if (pe && isFinite(parseFloat(pe.state))) {
      let p = parseFloat(pe.state);
      const u = String(pe.attributes?.unit_of_measurement || "");
      if (/ct|cent/i.test(u)) p /= 100;
      return p;
    }
    const p = Number(c.price);
    return isFinite(p) && c.price !== undefined && c.price !== "" ? p : 0.32;
  }

  /* ---- formatting ---- */
  _n(v, d) { return Number(v).toLocaleString(this._loc(), { minimumFractionDigits: d, maximumFractionDigits: d }); }
  _pw(w) {
    if (!isFinite(w)) return ["–", "W"];
    if (Math.abs(w) >= 1000) return [this._n(w / 1000, 2), "kW"];
    return [this._n(w, Math.abs(w) < 10 ? 1 : 0), "W"];
  }
  _pws(w) { const [a, b] = this._pw(w); return `${a} ${b}`; }
  _dur(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 60) return `${m} min`;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} h`;
  }
  _kwh(k) { return `${this._n(k, k < 10 ? 2 : 1)} kWh`; }
  _eur(k) { return `${this._n(k * this._price(), 2)} ${this._config.currency || "€"}`; }
  _clock(t) { return new Date(t).toLocaleTimeString(this._loc(), { hour: "2-digit", minute: "2-digit" }); }

  _dismissKey(a) { return `frigg-dismiss:${a.power}`; }
  _dismissed(a, end) {
    try { return Number(localStorage.getItem(this._dismissKey(a))) === end; } catch (e) { return !!(this._dis && this._dis[a.power] === end); }
  }

  /* ---- analysis ---- */
  _analyzeCycle(a, c, now) {
    const st = this._hass.states[a.power];
    const online = st && !BAD.includes(st.state);
    const pw = this._series(a.power);
    const p = online ? parseFloat(st.state) : NaN;
    const gap = Number(c.finish_delay) * 60e3;
    const minRun = Number(c.min_run) * 60e3;
    const mid = startOfDay(now);
    const segs = segments(pw, Number(c.run_threshold), gap).filter((s) => s.end == null || s.end - s.start >= minRun);
    const last = segs[segs.length - 1];
    let status = "off";
    if (!online) status = "offline";
    else if (last && last.end == null) status = "running";
    else if (last && now - last.end < gap && last.end - last.start >= minRun) status = "pause";
    else if (last && now - last.end < Number(c.done_hold) * 60e3 && !this._dismissed(a, last.end)) status = "done";
    else status = p > 0.3 ? "standby" : "off";
    const completed = segs.filter((s) => s.end != null && (!this._histStart || s.start > this._histStart + 1000));
    const avg = completed.length ? completed.reduce((x, s) => x + (s.end - s.start), 0) / completed.length : null;
    let todayE;
    if (a.energy && this._hass.states[a.energy]) {
      const ep = this._series(a.energy);
      todayE = deltaSince(ep, mid);
      if (/^wh$/i.test(this._hass.states[a.energy].attributes?.unit_of_measurement || "")) todayE /= 1000;
    } else todayE = integrate(pw, mid, now);
    const cst = a.current && this._hass.states[a.current];
    return {
      kind: "cycle", status, online, p, pw, segs, last,
      runE: last ? integrate(pw, last.start, last.end ?? now) : 0,
      runsToday: segs.filter((s) => (s.end ?? now) >= mid && s.start >= mid).length,
      avg, todayE,
      current: cst && !BAD.includes(cst.state) ? parseFloat(cst.state) : NaN,
    };
  }

  _analyzeDry(a, c, now) {
    const S = this._hass.states;
    const st = a.power && S[a.power];
    const online = !!st && !BAD.includes(st.state);
    const pw = this._series(a.power);
    const p = online ? parseFloat(st.state) : NaN;
    const thr = Number(c.run_threshold);
    const mid = startOfDay(now);
    const segs = a.power ? segments(pw, thr, 0) : [];
    let onToday = 0;
    for (const sg of segs) { const o = Math.min(sg.end ?? now, now) - Math.max(sg.start, mid); if (o > 0) onToday += o; }
    const hu = a.humidifier && S[a.humidifier];
    const huOn = hu ? hu.state === "on" : null;
    const target = hu && isFinite(parseFloat(hu.attributes?.humidity)) ? parseFloat(hu.attributes.humidity) : null;
    const hs = a.humidity && S[a.humidity];
    let hum = hs && !BAD.includes(hs.state) ? parseFloat(hs.state) : NaN;
    if (!isFinite(hum) && hu && isFinite(parseFloat(hu.attributes?.current_humidity))) hum = parseFloat(hu.attributes.current_humidity);
    const tk = a.tank && S[a.tank];
    const tankFull = !!tk && tk.state === "on";
    const action = hu?.attributes?.action;
    const running = (online && p > thr) || action === "drying";
    let todayE;
    if (a.energy && S[a.energy]) {
      todayE = deltaSince(this._series(a.energy), mid);
      if (/^wh$/i.test(S[a.energy].attributes?.unit_of_measurement || "")) todayE /= 1000;
    } else todayE = integrate(pw, mid, now);
    let status;
    if (tankFull) status = "alarm";
    else if (!online && !hu) status = "offline";
    else if (running) status = "drying";
    else if (huOn) status = "reached";
    else status = online && p > 0.3 ? "standby" : "off";
    const cst = a.current && S[a.current];
    return {
      kind: "dry", status, online, p, pw, segs, comp: running, hum, target, huOn, tankFull, tank: tk, todayE,
      onToday, duty: now > mid ? onToday / (now - mid) : 0,
      current: cst && !BAD.includes(cst.state) ? parseFloat(cst.state) : NaN,
    };
  }

  _probe(id, min, max, delay, label, now) {
    const st = id && this._hass.states[id];
    if (!st || BAD.includes(st.state)) return { id, label, v: NaN, state: "offline", min, max };
    const v = parseFloat(st.state);
    const out = (x) => x < min || x > max;
    let state = "ok", since = null;
    if (out(v)) {
      const pts = this._series(id);
      since = pts.length ? pts[pts.length - 1].t : now;
      for (let i = pts.length - 1; i >= 0; i--) {
        if (!isFinite(pts[i].v) || !out(pts[i].v)) break;
        since = pts[i].t;
      }
      state = now - since >= delay * 60e3 ? "alarm" : "warn";
    }
    return { id, label, v, state, since, min, max, dir: v > max ? "high" : v < min ? "low" : null, unit: st.attributes?.unit_of_measurement || "°C" };
  }

  _shelfDismissed(id, start) {
    try { return Number(localStorage.getItem(`frigg-shelf:${id}`)) === start; } catch (e) { return !!(this._dis && this._dis["s:" + id] === start); }
  }

  /** shelf-life assessment for one temperature probe */
  _shelf(p, c, now) {
    if (!isFinite(p.v)) return null;
    const freezer = p.max <= -5;
    const hrs = Number(c.spoil_hours) || 2;
    const thr = freezer ? Number(c.thaw_temp) : Number(c.spoil_temp);
    const unit = p.unit || "°C";
    const pts = this._series(p.id);
    const from = now - this._hours() * 3600e3;
    const exc = segments(pts, thr, 0).filter((s) => (s.end ?? now) > from).map((s) => {
      let peak = -Infinity;
      for (const q of pts) if (q.t >= s.start && q.t <= (s.end ?? now) && isFinite(q.v)) peak = Math.max(peak, q.v);
      return { ...s, dur: (s.end ?? now) - s.start, peak };
    });
    const T = (k) => this._t(k);
    const deg = `${this._n(thr, thr % 1 ? 1 : 0)} ${unit}`;
    const crit = exc.filter((e) => e.dur >= hrs * 3600e3).pop();
    if (crit && !this._shelfDismissed(p.id, crit.start)) {
      return { level: "crit", id: p.id, start: crit.start, title: T(freezer ? "sh_crit_z" : "sh_crit_f"),
        detail: `${this._clock(crit.start)}–${crit.end ? this._clock(crit.end) : T("now")} ${T("over")} ${deg} (${this._dur(crit.dur)}, ${T("peak")} ${this._n(crit.peak, 1)} ${unit}) · ${T(freezer ? "d_crit_z" : "d_crit_f")}` };
    }
    const cur = exc.length && exc[exc.length - 1].end == null ? exc[exc.length - 1] : null;
    if (cur) {
      return { level: "warn", title: T(freezer ? "sh_thawed" : "sh_short"),
        detail: `${T("over")} ${deg} ${T("since")} ${this._dur(cur.dur)} · ${T("left")} ${this._dur(hrs * 3600e3 - cur.dur)} ${T("until_crit")}${freezer ? " · " + T("d_thaw_z") : ""}` };
    }
    const v = p.v;
    if (freezer) {
      if (v >= 0) return { level: "warn", title: T("sh_thawing"), detail: T("d_thaw_z") };
      if (v > -12) return { level: "warn", title: T("sh_thawrisk"), detail: T("d_risk_z") };
      if (v > -18) return { level: "info", title: T("sh_shortok"), detail: T("d_short_z") };
      return { level: "ok", title: T("sh_opt"), detail: T("d_opt_z") };
    }
    if (v < 0) return { level: "info", title: T("sh_cold"), detail: T("d_cold_f") };
    if (v <= 5) return { level: "ok", title: T("sh_opt"), detail: T("d_opt_f") };
    return { level: "good", title: T("sh_good"), detail: T("d_good_f") };
  }

  _analyzeCool(a, c, now) {
    const st = a.power && this._hass.states[a.power];
    const online = st && !BAD.includes(st.state);
    const pw = this._series(a.power);
    const p = online ? parseFloat(st.state) : NaN;
    const thr = Number(c.run_threshold);
    const mid = startOfDay(now);
    const segs = a.power ? segments(pw, thr, 0) : [];
    const comp = online && p > thr;
    let onToday = 0;
    for (const s of segs) {
      const e = s.end ?? now;
      const o = Math.min(e, now) - Math.max(s.start, mid);
      if (o > 0) onToday += o;
    }
    const probes = [];
    const de = this._lang() === "de";
    if (a.temperature) probes.push(this._probe(a.temperature, Number(c.temp_min), Number(c.temp_max), Number(c.alarm_delay),
      a.temp_label || (a.type === "fridge_freezer" ? (de ? "Kühlteil" : "Fridge") : a.name || ""), now));
    if (a.type === "fridge_freezer" && a.temperature_2) probes.push(this._probe(a.temperature_2, Number(c.temp2_min), Number(c.temp2_max), Number(c.alarm_delay),
      a.temp2_label || (de ? "Gefrierteil" : "Freezer"), now));
    if (this._config.show_shelf !== false) for (const p of probes) p.shelf = this._shelf(p, c, now);
    let door = null;
    const ds = a.door && this._hass.states[a.door];
    if (ds && !BAD.includes(ds.state)) {
      const open = ds.state === "on" || ds.state === "open";
      const since = Date.parse(ds.last_changed);
      door = { open, since, state: !open ? "ok" : now - since >= Number(c.door_delay) * 60e3 ? "alarm" : "warn" };
    }
    let todayE;
    if (a.energy && this._hass.states[a.energy]) {
      todayE = deltaSince(this._series(a.energy), mid);
      if (/^wh$/i.test(this._hass.states[a.energy].attributes?.unit_of_measurement || "")) todayE /= 1000;
    } else todayE = integrate(pw, mid, now);
    const wStart = Math.max(this._histStart || now, now - this._hours() * 3600e3);
    const span = now - wStart;
    const yearE = span >= 6 * 3600e3 && pw.length ? (integrate(pw, wStart, now) / (span / 3600e3)) * 8760 : null;
    const states = [...probes.map((x) => x.state), door?.state];
    let status;
    if (!online && !probes.some((x) => x.state !== "offline")) status = "offline";
    else if (states.includes("alarm") || probes.some((x) => x.shelf?.level === "crit")) status = "alarm";
    else if (states.includes("warn")) status = "warn";
    else status = comp ? "cooling" : "resting";
    const cst = a.current && this._hass.states[a.current];
    return {
      kind: "cool", status, online, p, pw, segs, comp, probes, door, todayE, yearE,
      cycles: segs.filter((s) => s.start >= mid).length,
      duty: now > mid ? onToday / (now - mid) : 0,
      current: cst && !BAD.includes(cst.state) ? parseFloat(cst.state) : NaN,
    };
  }

  /* ---- rendering ---- */
  _schedule() {
    if (this._pending) return;
    this._pending = true;
    Promise.resolve().then(() => { this._pending = false; this._render(); });
  }

  _sig(now) {
    const S = this._hass.states;
    const parts = this._sigIds().map((id) => (S[id] ? S[id].state + "|" + S[id].last_updated : "-"));
    if (this._config.price_entity) parts.push(S[this._config.price_entity]?.state);
    return parts.join(";") + `#${this._histVer}#${this._cfgVer}#${this._dismissVer}#${this._armed || ""}#${Math.floor(now / 20000)}#${this._lang()}`;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const now = Date.now();
    const sig = this._sig(now);
    if (sig === this._lastSig) return;
    this._lastSig = sig;
    const c = this._config;
    const apps = this._apps();
    const data = apps.map((a) => {
      const cfg = this._cfg(a);
      const k = (TYPES[a.type] || TYPES.generic).kind;
      return { a, cfg, an: k === "cool" ? this._analyzeCool(a, cfg, now) : k === "dry" ? this._analyzeDry(a, cfg, now) : this._analyzeCycle(a, cfg, now) };
    });
    const cols = String(c.columns || "auto");
    const gridCols = cols === "auto" ? "repeat(auto-fit, minmax(290px, 1fr))" : `repeat(${Math.max(1, parseInt(cols, 10) || 1)}, minmax(0, 1fr))`;
    const showHeader = c.show_header !== false;
    this.shadowRoot.innerHTML = `<style>${STYLE}${friggThemeCss(c.theme)}</style>
      <ha-card class="${c.compact ? "compact" : ""}">
        ${showHeader ? this._header(data) : ""}
        ${apps.length ? `<div class="grid" style="grid-template-columns:${gridCols}">${data.map((d, i) => this._tile(d, i, now)).join("")}</div>`
          : `<div class="empty">${this._t("none")}</div>`}
      </ha-card>`;
  }

  _header(data) {
    const c = this._config;
    let running = 0, done = 0, alarm = 0, kwh = 0;
    for (const { an } of data) {
      if (an.status === "running" || an.status === "pause" || an.status === "drying") running++;
      if (an.status === "done") done++;
      if (an.status === "alarm") alarm++;
      if (isFinite(an.todayE)) kwh += an.todayE;
    }
    const chips = [];
    if (alarm) chips.push(`<span class="hchip alarm"><ha-icon icon="mdi:alert"></ha-icon>${alarm} ${this._t("n_alarm")}</span>`);
    if (running) chips.push(`<span class="hchip run"><ha-icon icon="mdi:play-circle-outline"></ha-icon>${running} ${this._t(running === 1 ? "n_running1" : "n_running")}</span>`);
    if (done) chips.push(`<span class="hchip done"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${done} ${this._t("n_done")}</span>`);
    if (c.show_summary !== false) {
      chips.push(`<span class="hchip"><ha-icon icon="mdi:lightning-bolt"></ha-icon>${this._kwh(kwh)}${c.show_costs !== false ? ` · ${this._eur(kwh)}` : ""}</span>`);
    }
    return `<div class="hdr"><div class="ttl"><ha-icon icon="${esc(c.icon || "mdi:home-heart")}"></ha-icon><span>${esc(c.title ?? this._t("title"))}</span></div>
      <div class="hchips">${chips.join("")}</div></div>${this._headerEntities()}`;
  }

  _statusInfo(an, cfg, now) {
    const s = an.status;
    const map = {
      drying: { col: "var(--ac)", txt: this._t("drying") + (isFinite(an.hum) ? ` · ${this._n(an.hum, 0)} %` : "") },
      reached: { col: COL.ok, txt: this._t("reached") },
      running: { col: "var(--ac)", txt: this._t("running") + (an.last ? ` · ${this._dur(now - an.last.start)}` : "") },
      pause: { col: COL.pause, txt: this._t("pause") + (an.last ? ` · ${this._dur(now - an.last.start)}` : "") },
      done: { col: COL.done, txt: `${this._t("done")} · ${an.last ? this._clock(an.last.end) : ""}` },
      standby: { col: COL.muted, txt: this._t("standby") },
      off: { col: COL.muted, txt: this._t("off") },
      offline: { col: "#9e9e9e", txt: this._t("offline") },
      cooling: { col: "var(--ac)", txt: this._t("cooling") },
      resting: { col: COL.ok, txt: this._t("resting") },
    };
    if (an.kind === "dry" && s === "alarm") return { col: COL.alarm, txt: this._t("tank_full") };
    if (s === "warn" || s === "alarm") {
      const col = s === "alarm" ? COL.alarm : COL.warn;
      if (an.door && an.door.state !== "ok") return { col, txt: `${this._t("door_open")} · ${this._dur(now - an.door.since)}` };
      const sc = s === "alarm" && an.probes.find((x) => x.shelf?.level === "crit" && x.state !== "alarm");
      if (sc && !an.probes.some((x) => x.state === "alarm")) return { col, txt: `${an.probes.length > 1 ? sc.label + ": " : ""}${this._t("shelf")} ${this._t("check")}` };
      const pr = an.probes.find((x) => x.state === s);
      return { col, txt: pr ? `${an.probes.length > 1 ? pr.label + " " : ""}${this._t(pr.dir === "high" ? "too_warm" : "too_cold")}${pr.since ? " · " + this._dur(now - pr.since) : ""}` : s };
    }
    return map[s] || { col: COL.muted, txt: s };
  }

  _tile({ a, cfg, an }, i, now) {
    const c = this._config;
    const color = a.color || cfg.color;
    const si = this._statusInfo(an, cfg, now);
    const active = ["running", "cooling", "drying"].includes(an.status);
    const animDelay = `-${((now % 4000) / 1000).toFixed(2)}s`;
    const iconAnim = an.kind === "cycle" ? (an.status === "running" ? "spin" : "") : an.comp ? "pulse" : "";
    const controls = an.kind === "dry" ? this._dryControls(a, an) : "";
    const name = a.name || TYPE_NAMES[a.type]?.[this._lang() === "de" ? 0 : 1] || a.power || "?";
    const sub = [];
    if (an.online && isFinite(an.p)) sub.push(this._pws(an.p));
    if (c.show_current !== false && isFinite(an.current)) sub.push(`${this._n(an.current, 2)} A`);
    const num = (id) => { const x = id && this._hass.states[id]; return x && !BAD.includes(x.state) ? parseFloat(x.state) : NaN; };
    const vv = num(a.voltage), amb = num(a.ambient);
    if (isFinite(vv)) sub.push(`${this._n(vv, 0)} V`);
    if (isFinite(amb)) sub.push(`${this._t("ambient")} ${this._n(amb, 1)} °C`);
    const chipCls = an.status === "done" ? "chip done-chip" : "chip";
    const chipTitle = an.status === "done" ? ` title="${this._t("dismiss")}"` : "";
    return `<div class="tile s-${an.status}${active ? " active" : ""}" style="--ac:${esc(color)};--sc:${si.col}" data-entity="${esc(a.power || a.temperature || "")}">
      <div class="top">
        <div class="ico ${iconAnim}" style="animation-delay:${animDelay}"><ha-icon icon="${esc(a.icon || cfg.icon)}"></ha-icon></div>
        <div class="nm"><div class="n">${esc(name)}</div><div class="sub">${sub.join(" · ") || "&nbsp;"}</div></div>
        <div class="${chipCls}" data-i="${i}"${chipTitle}><span class="dot"></span>${esc(si.txt)}</div>
        ${this._switchBtn(a.switch)}
      </div>
      <div class="body">
        <div class="gauges">${this._gauges(a, cfg, an, color)}</div>
        <div class="stats">${this._stats(a, cfg, an, now)}</div>
      </div>
      ${an.kind === "cool" ? this._shelfRows(an) : ""}
      ${controls}
      ${c.show_chart !== false && a.power ? this._chart(a, cfg, an, now, color) : ""}
    </div>`;
  }

  _gauges(a, cfg, an, color) {
    if (an.kind === "dry" && (isFinite(an.hum) || a.humidity)) {
      const lo = an.target != null ? an.target - 5 : Number(cfg.hum_min);
      const hi = an.target != null ? an.target + 5 : Number(cfg.hum_max);
      const zones = [
        { from: 20, to: Math.max(20, lo - 10), color: "#29b6f6" }, { from: Math.max(20, lo - 10), to: lo, color: "#7cb342" },
        { from: lo, to: hi, color: COL.ok }, { from: hi, to: hi + 10, color: COL.warn }, { from: hi + 10, to: 90, color: COL.alarm },
      ];
      const v = an.hum;
      const z = !isFinite(v) ? "#9e9e9e" : v > hi + 10 ? COL.alarm : v > hi ? COL.warn : v < lo - 10 ? "#29b6f6" : COL.ok;
      return this._gauge({ value: v, min: 20, max: 90, zones, color: z, text: isFinite(v) ? this._n(v, 0) : "–", unit: "%",
        label: an.target != null ? `${this._t("target")} ${this._n(an.target, 0)} %` : this._t("humidity"), entity: a.humidity || a.humidifier, glow: an.comp, mark: an.target });
    }
    if (an.kind === "cool" && an.probes.length) {
      return an.probes.map((p) => {
        const span = Math.max(4, p.max - p.min);
        const gmin = Math.floor(p.min - span * 0.45), gmax = Math.ceil(p.max + span * 0.45);
        const band = span * 0.15;
        const zones = [
          { from: gmin, to: p.min, color: COL.alarm }, { from: p.min, to: p.min + band, color: COL.warn },
          { from: p.min + band, to: p.max - band, color: COL.ok }, { from: p.max - band, to: p.max, color: COL.warn },
          { from: p.max, to: gmax, color: COL.alarm },
        ];
        const z = !isFinite(p.v) ? "#9e9e9e" : p.v < p.min || p.v > p.max ? COL.alarm : p.v < p.min + band || p.v > p.max - band ? COL.warn : COL.ok;
        return this._gauge({ value: p.v, min: gmin, max: gmax, zones, color: z, text: isFinite(p.v) ? this._n(p.v, 1) : "–", unit: p.unit, label: an.probes.length > 1 ? p.label : "", entity: p.id, blink: p.state === "alarm" });
      }).join("");
    }
    const max = Number(cfg.max_power) || 2000;
    const [txt, unit] = this._pw(an.p);
    return this._gauge({ value: isFinite(an.p) ? an.p : 0, min: 0, max, zones: [], color, text: txt, unit, label: this._t("power"), entity: a.power, glow: an.status === "running" || an.comp });
  }

  _gauge({ value, min, max, zones, color, text, unit, label, entity, glow, blink, mark }) {
    const ang = (v) => A0 + SWEEP * Math.min(1, Math.max(0, (v - min) / (max - min || 1)));
    const va = isFinite(value) ? ang(value) : A0;
    const [kx, ky] = polar(50, 47, 36, va);
    const zoneP = zones.map((z) => `<path d="${arc(50, 47, 43, ang(z.from), ang(z.to))}" stroke="${z.color}" class="g-zone"/>`).join("");
    const big = text.length > 5 ? 13 : 16;
    const [mx, my] = polar(50, 47, 43, A0), [Mx, My] = polar(50, 47, 43, A0 + SWEEP);
    const fmtEnd = (v) => (Math.abs(v) >= 1000 ? this._n(v / 1000, 1) + "k" : this._n(v, 0));
    return `<svg viewBox="0 0 100 84" class="gsvg${blink ? " blink" : ""}" data-entity="${esc(entity || "")}">
      <path d="${arc(50, 47, 36, A0, A0 + SWEEP)}" class="g-track"/>
      ${zoneP}
      ${isFinite(value) ? `<path d="${arc(50, 47, 36, A0, va)}" stroke="${color}" class="g-val${glow ? " glow" : ""}"/>` : ""}
      ${mark != null && isFinite(mark) ? (() => { const ma = A0 + SWEEP * Math.min(1, Math.max(0, (mark - min) / (max - min || 1))); const [x1, y1] = polar(50, 47, 30, ma), [x2, y2] = polar(50, 47, 46, ma); return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" class="g-mark"/>`; })() : ""}
      ${isFinite(value) ? `<circle cx="${kx.toFixed(2)}" cy="${ky.toFixed(2)}" r="4.2" fill="${color}" class="g-knob"/>` : ""}
      <text x="50" y="${label ? 51 : 53}" class="g-v" style="font-size:${big}px">${esc(text)}<tspan class="g-u" dx="1.5">${esc(unit)}</tspan></text>
      ${label ? `<text x="50" y="66" class="g-l">${esc(label)}</text>` : ""}
      <text x="${(mx + 2).toFixed(1)}" y="${(my + 9).toFixed(1)}" class="g-e">${fmtEnd(min)}</text>
      <text x="${(Mx - 2).toFixed(1)}" y="${(My + 9).toFixed(1)}" class="g-e">${fmtEnd(max)}</text>
    </svg>`;
  }

  _dryControls(a, an) {
    const S = this._hass.states, out = [];
    const hu = a.humidifier && S[a.humidifier];
    if (hu) {
      out.push(`<button class="ctl${an.huOn ? " on" : ""}" data-act="hu-toggle" data-e="${esc(a.humidifier)}"><ha-icon icon="mdi:power"></ha-icon>${this._t(an.huOn ? "on" : "off_s")}</button>`);
      if (an.target != null) {
        out.push(`<span class="tgt"><button class="ctl sq" data-act="hu-minus" data-e="${esc(a.humidifier)}"><ha-icon icon="mdi:minus"></ha-icon></button>
          <span class="tv">${this._t("target")} <b>${this._n(an.target, 0)} %</b></span>
          <button class="ctl sq" data-act="hu-plus" data-e="${esc(a.humidifier)}"><ha-icon icon="mdi:plus"></ha-icon></button></span>`);
      }
      const modes = hu.attributes?.available_modes;
      if (Array.isArray(modes) && modes.length > 1 && hu.attributes.mode)
        out.push(`<button class="ctl" data-act="hu-mode" data-e="${esc(a.humidifier)}"><ha-icon icon="mdi:tune-variant"></ha-icon>${esc(hu.attributes.mode)}</button>`);
    }
    const fn = a.fan && S[a.fan];
    if (fn && !BAD.includes(fn.state)) {
      const pct = parseFloat(fn.attributes?.percentage);
      const pm = fn.attributes?.preset_mode;
      const txt = isFinite(pct) ? `${this._n(pct, 0)} %` : pm || this._t(fn.state === "on" ? "on" : "off_s");
      out.push(`<button class="ctl${fn.state === "on" ? " on" : ""}" data-act="fan" data-e="${esc(a.fan)}"><ha-icon icon="mdi:fan"${fn.state === "on" ? ' class="spin"' : ""}></ha-icon>${this._t("fan")} ${esc(txt)}</button>`);
    }
    for (const x of a.toggles || []) {
      const e = this._ent(x), st = e && S[e.entity];
      if (!st) continue;
      const on = st.state === "on";
      const dom = e.entity.split(".")[0];
      const icon = e.icon || (dom === "automation" ? "mdi:robot-outline" : dom === "script" ? "mdi:script-text-outline" : "mdi:toggle-switch-variant");
      let name = e.name || st.attributes?.friendly_name || e.entity;
      out.push(`<button class="ctl${on ? " on" : ""}" data-toggle="${esc(e.entity)}"><ha-icon icon="${esc(icon)}"></ha-icon>${esc(name)}</button>`);
    }
    return out.length ? `<div class="ctls">${out.join("")}</div>` : "";
  }

  _switchBtn(id) {
    const st = id && this._hass.states[id];
    if (!st) return "";
    const on = st.state === "on", armed = this._armed === id;
    return `<button class="sw${on ? " on" : ""}${armed ? " armed" : ""}" data-switch="${esc(id)}" title="${esc(st.attributes?.friendly_name || id)}">
      <ha-icon icon="mdi:power"></ha-icon>${armed ? `<span>${this._t("off_q")}</span>` : ""}</button>`;
  }

  _headerEntities() {
    const list = (this._config.header_entities || []).map((x) => this._ent(x)).filter(Boolean);
    if (!list.length) return "";
    return `<div class="hents">${list.map((e) => {
      const st = this._hass.states[e.entity];
      if (!st) return "";
      const dom = e.entity.split(".")[0], at = st.attributes || {};
      const name = e.name || at.friendly_name || e.entity;
      let icon = e.icon || at.icon, val, cls = "";
      if (dom === "binary_sensor") {
        const on = st.state === "on";
        const door = ["door", "window", "opening", "garage_door"].includes(at.device_class) || /contact|t(ü|u)r|eingang|fenster/i.test(e.entity + name);
        icon = icon || (door ? (on ? "mdi:door-open" : "mdi:door-closed") : on ? "mdi:checkbox-blank-circle" : "mdi:checkbox-blank-circle-outline");
        val = door ? this._t(on ? "open" : "closed") : this._t(on ? "on" : "off_s");
        cls = on && door ? "warn" : "";
      } else if (dom === "switch" || dom === "light" || dom === "input_boolean") {
        const on = st.state === "on";
        icon = icon || (dom === "light" ? "mdi:lightbulb" : "mdi:toggle-switch-variant");
        val = this._t(on ? "on" : "off_s");
        cls = on ? "on" : "";
      } else {
        const v = parseFloat(st.state);
        icon = icon || (at.device_class === "temperature" ? "mdi:thermometer" : at.device_class === "humidity" ? "mdi:water-percent" : "mdi:information-outline");
        val = isFinite(v) ? `${this._n(v, Math.abs(v) < 100 && v % 1 ? 1 : 0)} ${at.unit_of_measurement || ""}` : st.state;
      }
      const tog = ["switch", "light", "input_boolean"].includes(dom);
      return `<span class="hent ${cls}" ${tog ? `data-toggle="${esc(e.entity)}"` : `data-entity="${esc(e.entity)}"`}><ha-icon icon="${esc(icon)}"></ha-icon><span class="hn">${esc(name)}</span><b>${esc(val)}</b></span>`;
    }).join("")}</div>`;
  }

  _extraStats(a) {
    const out = [];
    const costs = this._config.show_costs !== false;
    const ey = a.energy_year && this._hass.states[a.energy_year];
    if (ey && !BAD.includes(ey.state)) {
      let k = parseFloat(ey.state);
      if (/^wh$/i.test(ey.attributes?.unit_of_measurement || "")) k /= 1000;
      out.push(this._stat(this._t("year_e"), costs ? `${this._kwh(k)}<span class="cost">${this._eur(k)}</span>` : this._kwh(k)));
    }
    const ct = a.counter && this._hass.states[a.counter];
    if (ct && !BAD.includes(ct.state)) out.push(this._stat(this._t("counter"), this._n(parseFloat(ct.state), 0)));
    for (const x of a.extra_entities || []) {
      const e = this._ent(x), st = e && this._hass.states[e.entity];
      if (!st) continue;
      const v = parseFloat(st.state), u = st.attributes?.unit_of_measurement || "";
      const val = BAD.includes(st.state) ? "–" : isFinite(v) ? `${this._n(v, Math.abs(v) >= 100 || v % 1 === 0 ? 0 : 2)} ${u}` : st.state;
      out.push(this._stat(esc(e.name || st.attributes?.friendly_name || e.entity), esc(val)));
    }
    return out.join("");
  }

  _shelfRows(an) {
    const rows = an.probes.filter((p) => p.shelf);
    if (!rows.length) return "";
    if (rows.every((p) => ["ok", "good"].includes(p.shelf.level))) {
      return `<div class="shelf"><div class="sr lv-${rows.some((p) => p.shelf.level === "good") ? "good" : "ok"} one" title="${esc(rows.map((p) => `${p.label}: ${p.shelf.detail}`).join("\n"))}">
        <ha-icon icon="mdi:check-circle-outline"></ha-icon>
        <div class="st2"><div class="t"><span class="k">${this._t("shelf")}</span> ${rows.map((p) => `${rows.length > 1 ? esc(p.label) + " " : ""}<b class="g-${p.shelf.level}">${esc(p.shelf.title)}</b>`).join(" · ")}
        <span class="d1">${rows.length === 1 ? "· " + esc(rows[0].shelf.detail) : ""}</span></div></div></div></div>`;
    }
    const ic = { ok: "mdi:check-circle-outline", good: "mdi:check-circle-outline", info: "mdi:information-outline", warn: "mdi:timer-sand", crit: "mdi:alert-octagon-outline" };
    return `<div class="shelf">${rows.map((p) => {
      const sh = p.shelf;
      const lbl = rows.length > 1 || an.probes.length > 1 ? `${esc(p.label)} · ` : "";
      return `<div class="sr lv-${sh.level}"${sh.level === "crit" ? ` data-shelf="${esc(sh.id)}" data-start="${sh.start}" title="${this._t("dismiss")}"` : ""}>
        <ha-icon icon="${ic[sh.level]}"></ha-icon>
        <div class="st2"><div class="t"><span class="k">${this._t("shelf")}</span> ${lbl}<b>${esc(sh.title)}</b></div><div class="d">${esc(sh.detail)}</div></div>
      </div>`;
    }).join("")}</div>`;
  }

  _stat(label, value, sub, cls = "") {
    return `<div class="st ${cls}"><div class="sl">${label}</div><div class="sv">${value}</div>${sub ? `<div class="ss">${sub}</div>` : ""}</div>`;
  }

  _stats(a, cfg, an, now) {
    return this._stats0(a, cfg, an, now) + this._extraStats(a);
  }

  _stats0(a, cfg, an, now) {
    const c = this._config, costs = c.show_costs !== false;
    const out = [];
    const ek = (k) => (costs ? `${this._kwh(k)}<span class="cost">${this._eur(k)}</span>` : this._kwh(k));
    if (an.kind === "dry") {
      const S = this._hass.states;
      const hv = isFinite(an.hum) ? `${this._n(an.hum, 0)} %` : "–";
      const lo = an.target != null ? an.target - 5 : Number(cfg.hum_min), hi = an.target != null ? an.target + 5 : Number(cfg.hum_max);
      const ev = !isFinite(an.hum) ? "" : an.hum > hi ? this._t("too_humid") : an.hum < lo - 10 ? this._t("too_dry") : this._t("dry_ok");
      out.push(this._stat(this._t("humidity"), hv, an.target != null ? `${this._t("target")} ${this._n(an.target, 0)} % · ${ev}` : ev, an.hum > hi ? "warnv" : ""));
      out.push(this._stat(this._t("power"), an.online ? this._pws(an.p) : "–", "", an.comp ? "hl" : ""));
      out.push(this._stat(this._t("runtime"), this._dur(an.onToday), `${this._t("duty")} ${this._n(an.duty * 100, 0)} %`));
      out.push(this._stat(this._t("today"), ek(an.todayE)));
      if (an.tank) out.push(this._stat(this._t("tank"), this._t(an.tankFull ? "tank_f" : "tank_ok"), "", an.tankFull ? "bad" : ""));
      const ss = a.status_entity && S[a.status_entity];
      if (ss) out.push(this._stat(this._t("status"), esc(this._hass.formatEntityState ? this._hass.formatEntityState(ss) : ss.state)));
      return out.join("");
    }
    if (an.kind === "cycle") {
      if (an.status === "running" || an.status === "pause") {
        let sub = `${this._t("since")} ${this._clock(an.last.start)}`;
        if (an.avg && an.avg > now - an.last.start) sub += ` · ${this._t("est")} ${this._dur(an.avg - (now - an.last.start))}`;
        out.push(this._stat(this._t("run"), this._dur(now - an.last.start), sub, "hl"));
        out.push(this._stat(this._t("run_energy"), ek(an.runE)));
      } else if (an.last) {
        out.push(this._stat(this._t("last_run"), this._dur(an.last.end - an.last.start), `${this._t("ended")} ${this._clock(an.last.end)}`, an.status === "done" ? "hl" : ""));
        out.push(this._stat(this._t("run_energy"), ek(an.runE)));
      } else {
        out.push(this._stat(this._t("power"), this._pws(an.p)));
      }
      out.push(this._stat(this._t("today"), ek(an.todayE)));
      out.push(this._stat(this._t("runs_today"), String(an.runsToday), an.avg ? `${this._t("avg")} ${this._dur(an.avg)}` : ""));
    } else {
      out.push(this._stat(this._t("compressor"), an.online ? (an.comp ? this._pws(an.p) : this._t("off")) : "–", "", an.comp ? "hl" : ""));
      out.push(this._stat(this._t("cycles"), String(an.cycles), `${this._t("duty")} ${this._n(an.duty * 100, 0)} %`));
      out.push(this._stat(this._t("today"), ek(an.todayE)));
      if (an.yearE != null) out.push(this._stat(this._t("year"), `${this._n(an.yearE, 0)} kWh`, costs ? `${this._eur(an.yearE)}${this._t("per_year")}` : ""));
      if (an.door) out.push(this._stat(this._t("door"), an.door.open ? this._t("door_open") : "✓", an.door.open ? this._dur(now - an.door.since) : "", an.door.state !== "ok" ? "bad" : ""));
    }
    return out.join("");
  }

  _chart(a, cfg, an, now, color) {
    const hrs = this._hours();
    const from = now - hrs * 3600e3, N = 144, W = 300, H = 56, top = 4;
    const pw = buckets(an.pw, from, now, N, "max");
    const fin = pw.filter(isFinite);
    const thr = Number(cfg.run_threshold);
    const pmax = Math.max(thr * 2, 1, ...fin) * 1.08;
    const y = (v) => H - (Math.max(0, v) / pmax) * (H - top);
    const bw = W / N;
    let d = `M0 ${H}`;
    for (let b = 0; b < N; b++) {
      const v = isFinite(pw[b]) ? pw[b] : 0;
      d += ` L${(b * bw).toFixed(1)} ${y(v).toFixed(1)} L${((b + 1) * bw).toFixed(1)} ${y(v).toFixed(1)}`;
    }
    const line = d.replace(/^M0 \S+ L/, "M") ;
    d += ` L${W} ${H} Z`;
    const gid = `${this._uid}-g-${(a.power || "").replace(/[^a-z0-9]/gi, "")}`;
    const x = (t) => ((t - from) / (now - from)) * W;
    let shade = "";
    if (an.kind === "cycle") {
      for (const s of an.segs) {
        const e = s.end ?? now;
        if (e < from) continue;
        const x0 = Math.max(0, x(s.start)), x1 = Math.min(W, x(e));
        shade += `<rect x="${x0.toFixed(1)}" y="0" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${H}" class="seg"/>`;
      }
    }
    let temps = "";
    if (an.kind === "cool") {
      const tc = ["#e0f7fa", "#b39ddb"];
      an.probes.forEach((p, k) => {
        const pts = buckets(this._series(p.id), from, now, N, "last");
        const span = Math.max(4, p.max - p.min);
        const lo = p.min - span * 0.45, hi = p.max + span * 0.45;
        let path = "", pen = false;
        pts.forEach((v, b) => {
          if (!isFinite(v)) { pen = false; return; }
          const yy = H - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (H - top);
          path += `${pen ? "L" : "M"}${((b + 0.5) * bw).toFixed(1)} ${yy.toFixed(1)} `;
          pen = true;
        });
        if (path) temps += `<path d="${path}" class="tline" stroke="${tc[k] || tc[0]}"/>`;
      });
    }
    if (an.kind === "dry" && a.humidity) {
      const pts = buckets(this._series(a.humidity), from, now, N, "last");
      const yy = (v) => H - ((Math.min(90, Math.max(20, v)) - 20) / 70) * (H - top);
      let path = "", pen = false;
      pts.forEach((v, b) => { if (!isFinite(v)) { pen = false; return; } path += `${pen ? "L" : "M"}${((b + 0.5) * bw).toFixed(1)} ${yy(v).toFixed(1)} `; pen = true; });
      if (path) temps += `<path d="${path}" class="tline" stroke="#e0f7fa"/>`;
      if (an.target != null) temps += `<line x1="0" x2="${W}" y1="${yy(an.target).toFixed(1)}" y2="${yy(an.target).toFixed(1)}" class="thr tgtl"/>`;
    }
    const half = hrs / 2;
    const legend = an.kind === "dry" && a.humidity
      ? `<span><i style="background:#e0f7fa"></i>%</span><span><i style="background:${esc(color)}"></i>W</span>`
      : an.kind === "cool" && an.probes.length
      ? an.probes.map((p, k) => `<span><i style="background:${["#e0f7fa", "#b39ddb"][k]}"></i>${esc(p.label || "°C")}</span>`).join("") + `<span><i style="background:${esc(color)}"></i>W</span>`
      : "";
    return `<div class="chart" data-entity="${esc(a.power)}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${esc(color)}" stop-opacity=".55"/><stop offset="1" stop-color="${esc(color)}" stop-opacity=".03"/></linearGradient></defs>
        ${shade}
        <path d="${d}" fill="url(#${gid})"/>
        <path d="${line}" class="pline" stroke="${esc(color)}"/>
        ${fin.length && Math.max(...fin) > thr ? `<line x1="0" x2="${W}" y1="${y(thr).toFixed(1)}" y2="${y(thr).toFixed(1)}" class="thr"/>` : ""}
        ${temps}
      </svg>
      <div class="axis"><span>−${this._n(hrs, 0)} h</span><span class="mx">max ${this._pws(fin.length ? Math.max(...fin) : 0)}</span>${legend ? `<span class="lg">${legend}</span>` : `<span>−${this._n(half, half % 1 ? 1 : 0)} h</span>`}<span>${this._t("now")}</span></div>
    </div>`;
  }

  _onClick(e) {
    const path = e.composedPath();
    const chip = path.find((el) => el.classList?.contains("done-chip"));
    if (chip) {
      e.stopPropagation();
      const a = this._apps()[Number(chip.dataset.i)];
      const an = this._analyzeCycle(a, this._cfg(a), Date.now());
      if (an.last?.end) {
        try { localStorage.setItem(this._dismissKey(a), String(an.last.end)); }
        catch (err) { this._dis = { ...(this._dis || {}), [a.power]: an.last.end }; }
        this._dismissVer++;
        this._render();
      }
      return;
    }
    const sw = path.find((el) => el.dataset && el.dataset.switch);
    if (sw) {
      e.stopPropagation();
      const id = sw.dataset.switch, st = this._hass.states[id];
      const dom = id.split(".")[0];
      if (st?.state === "on" && this._armed !== id) {
        this._armed = id;
        clearTimeout(this._armT);
        this._armT = setTimeout(() => { this._armed = null; this._render(); }, 4000);
        this._render();
        return;
      }
      this._armed = null;
      this._hass.callService(dom === "light" ? "light" : dom === "input_boolean" ? "input_boolean" : "switch", st?.state === "on" ? "turn_off" : "turn_on", { entity_id: id });
      this._render();
      return;
    }
    const act = path.find((el) => el.dataset && el.dataset.act);
    if (act) {
      e.stopPropagation();
      const id = act.dataset.e, st = this._hass.states[id];
      if (!st) return;
      const at = st.attributes || {};
      const a = this._config.appliances.find((x) => x.humidifier === id || x.fan === id) || {};
      const step = Number(a.hum_step) || TYPES.dehumidifier.hum_step;
      switch (act.dataset.act) {
        case "hu-toggle": this._hass.callService("humidifier", st.state === "on" ? "turn_off" : "turn_on", { entity_id: id }); break;
        case "hu-minus": case "hu-plus": {
          const mn = Number(at.min_humidity ?? 30), mx = Number(at.max_humidity ?? 80);
          const cur = Number(at.humidity);
          const nv = Math.min(mx, Math.max(mn, (Math.round(cur / step) * step) + (act.dataset.act === "hu-plus" ? step : -step)));
          this._hass.callService("humidifier", "set_humidity", { entity_id: id, humidity: nv });
          break;
        }
        case "hu-mode": {
          const m = at.available_modes || [];
          this._hass.callService("humidifier", "set_mode", { entity_id: id, mode: m[(m.indexOf(at.mode) + 1) % m.length] });
          break;
        }
        case "fan": {
          const pm = at.preset_modes, pct = parseFloat(at.percentage);
          if (isFinite(pct) && at.percentage_step) {
            const stp = Number(at.percentage_step) || 33.33;
            let n = pct + stp;
            if (st.state !== "on") n = stp;
            if (n > 100.5) this._hass.callService("fan", "turn_off", { entity_id: id });
            else this._hass.callService("fan", "set_percentage", { entity_id: id, percentage: Math.min(100, Math.round(n)) });
          } else if (Array.isArray(pm) && pm.length) {
            this._hass.callService("fan", "set_preset_mode", { entity_id: id, preset_mode: pm[(pm.indexOf(at.preset_mode) + 1) % pm.length] });
          } else this._hass.callService("fan", "toggle", { entity_id: id });
          break;
        }
      }
      return;
    }
    const tg = path.find((el) => el.dataset && el.dataset.toggle);
    if (tg) {
      e.stopPropagation();
      const id = tg.dataset.toggle, dom = id.split(".")[0];
      this._hass.callService(dom, "toggle", { entity_id: id });
      return;
    }
    const sr = path.find((el) => el.dataset && el.dataset.shelf);
    if (sr) {
      e.stopPropagation();
      try { localStorage.setItem(`frigg-shelf:${sr.dataset.shelf}`, sr.dataset.start); }
      catch (err) { this._dis = { ...(this._dis || {}), ["s:" + sr.dataset.shelf]: Number(sr.dataset.start) }; }
      this._dismissVer++;
      this._render();
      return;
    }
    const el = path.find((x) => x.dataset && x.dataset.entity);
    if (el && el.dataset.entity) {
      const ev = new Event("hass-more-info", { bubbles: true, composed: true });
      ev.detail = { entityId: el.dataset.entity };
      this.dispatchEvent(ev);
    }
  }
}

const STYLE = `
:host{display:block}
ha-card{padding:14px 14px 12px;overflow:hidden}
.hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 2px 12px}
.ttl{display:flex;align-items:center;gap:8px;font-size:1.25rem;font-weight:500;letter-spacing:.2px}
.ttl ha-icon{--mdc-icon-size:24px;color:var(--primary-color)}
.hchips{display:flex;gap:6px;flex-wrap:wrap}
.hchip{display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:3px 9px 3px 7px;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 7%,transparent);color:var(--secondary-text-color);white-space:nowrap}
.hchip ha-icon{--mdc-icon-size:15px}
.hchip.run{color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 14%,transparent)}
.hchip.done{color:${COL.done};background:color-mix(in srgb,${COL.done} 15%,transparent)}
.hchip.alarm{color:#fff;background:${COL.alarm};animation:blink 1.2s ease-in-out infinite}
.grid{display:grid;gap:12px}
.hents{display:flex;flex-wrap:wrap;gap:6px;margin:-4px 2px 12px}
.hent{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:4px 10px 4px 8px;border-radius:10px;cursor:pointer;
  background:color-mix(in srgb,var(--primary-text-color) 6%,transparent);color:var(--secondary-text-color)}
.hent ha-icon{--mdc-icon-size:16px}.hent b{color:var(--primary-text-color);font-weight:500}
.hent.on{color:#ffc107;background:color-mix(in srgb,#ffc107 14%,transparent)}
.hent.warn{color:${COL.warn};background:color-mix(in srgb,${COL.warn} 14%,transparent)}.hent.warn b{color:${COL.warn}}
.ctls{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:center}
.ctl{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:999px;border:1px solid var(--divider-color,rgba(127,127,127,.3));
  background:transparent;color:var(--secondary-text-color);cursor:pointer;font:inherit;font-size:12px;font-weight:500;white-space:nowrap}
.ctl ha-icon{--mdc-icon-size:16px}.ctl ha-icon.spin{animation:spin 1.4s linear infinite}
.ctl.on{color:var(--ac);border-color:color-mix(in srgb,var(--ac) 45%,transparent);background:color-mix(in srgb,var(--ac) 12%,transparent)}
.ctl.sq{width:30px;padding:0;justify-content:center}
.tgt{display:inline-flex;align-items:center;gap:6px}.tgt .tv{font-size:12px;color:var(--secondary-text-color)}.tgt .tv b{color:var(--primary-text-color)}
.g-mark{stroke:var(--primary-text-color);stroke-width:1.6;stroke-linecap:round;opacity:.85}
.tgtl{stroke:#e0f7fa;opacity:.55}
.st.warnv .sv{color:${COL.warn}}
.sw{flex:none;display:inline-flex;align-items:center;gap:4px;height:30px;min-width:30px;padding:0 7px;border-radius:999px;border:1px solid var(--divider-color,rgba(127,127,127,.3));
  background:transparent;color:var(--secondary-text-color);cursor:pointer;font:inherit;font-size:12px;font-weight:600}
.sw ha-icon{--mdc-icon-size:17px}
.sw.on{color:var(--ac);border-color:color-mix(in srgb,var(--ac) 50%,transparent);background:color-mix(in srgb,var(--ac) 12%,transparent)}
.sw.armed{color:#fff;background:${COL.alarm};border-color:${COL.alarm}}
.empty{padding:18px;color:var(--secondary-text-color);text-align:center}
.tile{position:relative;border-radius:16px;padding:12px 12px 8px;cursor:pointer;
  background:linear-gradient(140deg,color-mix(in srgb,var(--ac) 13%,transparent),color-mix(in srgb,var(--ac) 2%,transparent) 55%,transparent);
  border:1px solid color-mix(in srgb,var(--ac) 22%,var(--divider-color,rgba(127,127,127,.2)));transition:box-shadow .3s,border-color .3s}
.tile.active{box-shadow:0 0 0 1px color-mix(in srgb,var(--ac) 35%,transparent),0 6px 22px -10px var(--ac)}
.tile.s-alarm{border-color:${COL.alarm};animation:alarmglow 1.4s ease-in-out infinite}
.tile.s-warn{border-color:${COL.warn}}
.tile.s-done{border-color:color-mix(in srgb,${COL.done} 60%,transparent)}
.top{display:flex;align-items:center;gap:10px}
.ico{width:40px;height:40px;flex:none;border-radius:12px;display:grid;place-items:center;color:var(--ac);background:color-mix(in srgb,var(--ac) 16%,transparent)}
.ico ha-icon{--mdc-icon-size:24px}
.ico.spin ha-icon{animation:spin 1.6s linear infinite;animation-delay:inherit}
.ico.pulse{animation:pulse 2.4s ease-in-out infinite}
.nm{flex:1;min-width:0}
.n{font-weight:500;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:12px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;white-space:nowrap;color:var(--sc);background:color-mix(in srgb,var(--sc) 15%,transparent)}
.chip .dot{width:7px;height:7px;border-radius:50%;background:var(--sc)}
.s-running .chip .dot,.s-cooling .chip .dot{animation:blink 1.6s ease-in-out infinite}
.s-alarm .chip{color:#fff;background:${COL.alarm};animation:blink 1.2s ease-in-out infinite}
.s-alarm .chip .dot{background:#fff}
.done-chip{cursor:pointer}
.body{display:flex;gap:10px;align-items:center;margin-top:8px}
.gauges{display:flex;gap:2px;flex:none}
.gsvg{width:112px;height:auto;display:block;overflow:visible}
.compact .gsvg{width:88px}
.g-track{fill:none;stroke:color-mix(in srgb,var(--primary-text-color) 10%,transparent);stroke-width:7;stroke-linecap:round}
.g-zone{fill:none;stroke-width:2.4;opacity:.85}
.g-val{fill:none;stroke-width:7;stroke-linecap:round;transition:all .6s}
.g-val.glow{filter:drop-shadow(0 0 3px currentColor)}
.g-knob{stroke:var(--card-background-color,var(--ha-card-background,#fff));stroke-width:2}
.g-v{text-anchor:middle;fill:var(--primary-text-color);font-weight:500}
.g-u{font-size:7.5px;fill:var(--secondary-text-color);font-weight:400}
.g-l{text-anchor:middle;font-size:7.5px;fill:var(--secondary-text-color)}
.g-e{text-anchor:middle;font-size:6px;fill:var(--secondary-text-color);opacity:.7}
.blink{animation:blink 1.2s ease-in-out infinite}
.stats{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}
.st{min-width:0}
.sl{font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sv{font-size:14.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sv .cost{display:block;font-size:11.5px;font-weight:400;color:var(--secondary-text-color)}
.ss{font-size:11px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st.hl .sv{color:var(--ac)}
.s-done .st.hl .sv{color:${COL.done}}
.st.bad .sv{color:${COL.alarm}}
.compact .stats{gap:3px 8px}.compact .sv{font-size:13px}
.shelf{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.sr{display:flex;gap:8px;align-items:flex-start;padding:7px 9px;border-radius:10px;background:color-mix(in srgb,var(--lc) 11%,transparent);border-left:3px solid var(--lc);--lc:${COL.ok}}
.sr ha-icon{--mdc-icon-size:18px;color:var(--lc);flex:none;margin-top:1px}
.sr .st2{min-width:0}
.sr .t{font-size:13px}.sr .t b{color:var(--lc);font-weight:600}
.sr .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--secondary-text-color);margin-right:2px}
.sr .d{font-size:11.5px;color:var(--secondary-text-color);line-height:1.35}
.sr.one{padding:5px 9px;align-items:center}.sr.one ha-icon{margin-top:0}.sr .d1{font-size:11.5px;color:var(--secondary-text-color)}
.sr b.g-good{color:#7cb342}.sr b.g-ok{color:${COL.ok}}
.sr.lv-good{--lc:#7cb342}.sr.lv-info{--lc:#29b6f6}.sr.lv-warn{--lc:${COL.warn}}
.sr.lv-crit{--lc:${COL.alarm};cursor:pointer;animation:blink 1.6s ease-in-out infinite}
.chart{margin-top:8px}
.chart svg{width:100%;height:48px;display:block;overflow:visible}
.pline{fill:none;stroke-width:1.3;vector-effect:non-scaling-stroke}
.tline{fill:none;stroke-width:1.4;vector-effect:non-scaling-stroke;opacity:.9}
.thr{stroke:var(--secondary-text-color);stroke-dasharray:3 3;stroke-width:1;opacity:.45;vector-effect:non-scaling-stroke}
.seg{fill:var(--ac);opacity:.08}
.axis{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10px;color:var(--secondary-text-color);margin-top:2px}
.axis .mx{opacity:.8}
.axis .lg{display:flex;gap:8px}.axis .lg i{display:inline-block;width:8px;height:3px;border-radius:2px;margin-right:3px;vertical-align:middle}
@media (max-width:420px){.gsvg{width:96px}.stats{grid-template-columns:1fr}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ac) 45%,transparent)}50%{box-shadow:0 0 0 6px transparent}}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes alarmglow{0%,100%{box-shadow:0 0 0 0 rgba(229,57,53,.0)}50%{box-shadow:0 0 0 3px rgba(229,57,53,.35)}}
`;

/* ---------- editor ---------- */
class FriggApplianceCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config, appliances: (config.appliances || []).map((a) => ({ ...a })) };
    this._render();
  }
  set hass(h) { this._hass = h; this._render(); }

  _de() { return (this._hass?.locale?.language || this._hass?.language || "de").startsWith("de"); }
  _fire() {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
  }
  _clean(o) {
    const r = {};
    for (const [k, v] of Object.entries(o)) if (v !== "" && v !== undefined && v !== null) r[k] = v;
    return r;
  }

  _render() {
    if (!this._hass || !this._config) return;
    const de = this._de();
    if (!this._root) {
      this._root = document.createElement("div");
      this._root.innerHTML = `<style>
        .apps{display:flex;flex-direction:column;gap:8px;margin-top:16px}
        .h{font-weight:500;margin:18px 0 4px;display:flex;align-items:center;gap:6px}
        ha-expansion-panel{--expansion-panel-summary-padding:0 8px}
        .bar{display:flex;gap:4px;justify-content:flex-end;margin:4px 0 8px}
        .bar button,.add{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);border-radius:8px;padding:5px 9px;cursor:pointer;font:inherit;font-size:13px}
        .bar button:hover,.add:hover{background:color-mix(in srgb,var(--primary-color) 10%,transparent)}
        .bar button.del{color:var(--error-color,#db4437)}
        .add{margin-top:10px;color:var(--primary-color);border-color:var(--primary-color)}
        .ph{display:flex;align-items:center;gap:8px}
        .ver{font-size:11px;color:var(--secondary-text-color);margin-top:14px;text-align:right}
      </style>`;
      this._gform = document.createElement("ha-form");
      this._gform.computeLabel = (s) => this._label(s);
      this._gform.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const v = this._clean(e.detail.value);
        this._config = { ...v, appliances: this._config.appliances };
        this._fire();
      });
      this._head = document.createElement("div");
      this._head.className = "h";
      this._list = document.createElement("div");
      this._list.className = "apps";
      this._add = document.createElement("button");
      this._add.className = "add";
      this._add.addEventListener("click", () => {
        this._config = { ...this._config, appliances: [...this._config.appliances, { type: "washer" }] };
        this._open = new Set([...(this._open || []), this._config.appliances.length - 1]);
        this._rebuild = true;
        this._fire();
        this._render();
      });
      this._ver = document.createElement("div");
      this._ver.className = "ver";
      this._ver.textContent = `Frigg Appliance Card v${FRIGG_VERSION}`;
      this._root.append(this._gform, this._head, this._list, this._add, this._ver);
      this.appendChild(this._root);
      this._panels = [];
      this._open = this._open || new Set();
    }
    this._head.innerHTML = `<ha-icon icon="mdi:home-heart"></ha-icon>${de ? "Geräte" : "Appliances"}`;
    this._add.innerHTML = `<ha-icon icon="mdi:plus"></ha-icon>${de ? "Gerät hinzufügen" : "Add appliance"}`;
    const { appliances, ...glob } = this._config;
    this._gform.hass = this._hass;
    this._gform.data = glob;
    this._gform.schema = this._globalSchema();

    if (this._rebuild || this._panels.length !== appliances.length) this._buildPanels();
    appliances.forEach((a, i) => {
      const p = this._panels[i];
      const t = TYPES[a.type] ? a.type : "generic";
      p.panel.header = `${a.name || TYPE_NAMES[t][de ? 0 : 1]}${a.power ? "" : de ? "  (Leistungssensor fehlt)" : "  (power sensor missing)"}`;
      p.panel.leftChevron = false;
      p.form.hass = this._hass;
      p.form.data = a;
      p.form.schema = this._appSchema(t);
      p.up.disabled = i === 0;
      p.down.disabled = i === appliances.length - 1;
    });
  }

  _buildPanels() {
    this._rebuild = false;
    this._list.innerHTML = "";
    this._panels = [];
    const de = this._de();
    this._config.appliances.forEach((a, i) => {
      const panel = document.createElement("ha-expansion-panel");
      panel.outlined = true;
      panel.expanded = this._open.has(i);
      panel.addEventListener("expanded-changed", (e) => {
        if (e.detail?.expanded) this._open.add(i); else this._open.delete(i);
      });
      const t = TYPES[a.type] ? a.type : "generic";
      const icon = document.createElement("ha-icon");
      icon.slot = "icons";
      icon.setAttribute("icon", a.icon || TYPES[t].icon);
      const bar = document.createElement("div");
      bar.className = "bar";
      const mk = (ic, txt, cls, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        if (cls) b.className = cls;
        b.innerHTML = `<ha-icon icon="${ic}" style="--mdc-icon-size:18px"></ha-icon>${txt}`;
        b.addEventListener("click", fn);
        bar.appendChild(b);
        return b;
      };
      const up = mk("mdi:arrow-up", "", "", () => this._move(i, -1));
      const down = mk("mdi:arrow-down", "", "", () => this._move(i, 1));
      mk("mdi:delete-outline", de ? "Entfernen" : "Remove", "del", () => {
        const arr = this._config.appliances.slice();
        arr.splice(i, 1);
        this._config = { ...this._config, appliances: arr };
        this._open = new Set([...this._open].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        this._rebuild = true;
        this._fire();
        this._render();
      });
      const form = document.createElement("ha-form");
      form.computeLabel = (s) => this._label(s, this._config.appliances[i]?.type);
      form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const arr = this._config.appliances.slice();
        arr[i] = this._clean(e.detail.value);
        this._config = { ...this._config, appliances: arr };
        icon.setAttribute("icon", arr[i].icon || (TYPES[arr[i].type] || TYPES.generic).icon);
        this._fire();
        this._render();
      });
      panel.append(icon, bar, form);
      this._list.appendChild(panel);
      this._panels.push({ panel, form, up, down });
    });
  }

  _move(i, d) {
    const arr = this._config.appliances.slice();
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    this._config = { ...this._config, appliances: arr };
    const oi = this._open.has(i), oj = this._open.has(j);
    this._open.delete(i); this._open.delete(j);
    if (oi) this._open.add(j);
    if (oj) this._open.add(i);
    this._rebuild = true;
    this._fire();
    this._render();
  }

  _globalSchema() {
    const de = this._de();
    const opt = (v, d, e) => ({ value: v, label: de ? d : e });
    return [
      { type: "grid", name: "", schema: [
        { name: "title", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
      ] },
      { type: "grid", name: "", schema: [
        { name: "price", selector: { number: { min: 0, max: 2, step: 0.001, mode: "box", unit_of_measurement: "€/kWh" } } },
        { name: "price_entity", selector: { entity: { domain: ["sensor", "input_number"] } } },
      ] },
      { name: "header_entities", selector: { entity: { multiple: true } } },
      { type: "grid", name: "", schema: [
        { name: "columns", selector: { select: { mode: "dropdown", options: [opt("auto", "Automatisch", "Auto"), opt("1", "1 Spalte", "1 column"), opt("2", "2 Spalten", "2 columns"), opt("3", "3 Spalten", "3 columns")] } } },
        { name: "history_hours", selector: { number: { min: 2, max: 168, step: 1, mode: "box", unit_of_measurement: "h" } } },
      ] },
      { type: "expandable", name: "display", flatten: true, title: de ? "Anzeige" : "Display", icon: "mdi:eye-settings-outline", schema: [
        { type: "grid", name: "", schema: [
          { name: "show_header", selector: { boolean: {} } },
          { name: "show_summary", selector: { boolean: {} } },
          { name: "show_chart", selector: { boolean: {} } },
          { name: "show_costs", selector: { boolean: {} } },
          { name: "show_current", selector: { boolean: {} } },
          { name: "show_shelf", selector: { boolean: {} } },
          { name: "compact", selector: { boolean: {} } },
        ] },
        { name: "theme", selector: { select: { mode: "dropdown", options: friggThemeOpts(de) } } },
        { name: "currency", selector: { text: {} } },
      ] },
    ];
  }

  _appSchema(t) {
    const de = this._de();
    const cool = isCool(t), dry = (TYPES[t] || {}).kind === "dry";
    const typeOpts = Object.keys(TYPES).map((k) => ({ value: k, label: TYPE_NAMES[k][de ? 0 : 1] }));
    const num = (name, min, max, step, unit) => ({ name, selector: { number: { min, max, step, mode: "box", unit_of_measurement: unit } } });
    const s = [
      { type: "grid", name: "", schema: [
        { name: "name", selector: { text: {} } },
        { name: "type", selector: { select: { mode: "dropdown", options: typeOpts } } },
      ] },
      { name: "power", selector: { entity: { domain: "sensor" } } },
      { type: "grid", name: "", schema: [
        { name: "current", selector: { entity: { domain: "sensor" } } },
        { name: "energy", selector: { entity: { domain: "sensor" } } },
        { name: "voltage", selector: { entity: { domain: "sensor" } } },
        { name: "ambient", selector: { entity: { domain: "sensor" } } },
        { name: "energy_year", selector: { entity: { domain: "sensor" } } },
        { name: "counter", selector: { entity: { domain: ["counter", "sensor", "input_number"] } } },
        { name: "switch", selector: { entity: { domain: ["switch", "input_boolean"] } } },
      ] },
      { name: "extra_entities", selector: { entity: { multiple: true } } },
    ];
    if (dry) {
      s.push({ type: "grid", name: "", schema: [
        { name: "humidifier", selector: { entity: { domain: "humidifier" } } },
        { name: "humidity", selector: { entity: { domain: "sensor" } } },
        { name: "fan", selector: { entity: { domain: "fan" } } },
        { name: "tank", selector: { entity: { domain: "binary_sensor" } } },
        { name: "status_entity", selector: { entity: {} } },
      ] });
      s.push({ name: "toggles", selector: { entity: { multiple: true, domain: ["automation", "switch", "input_boolean", "script"] } } });
    }
    if (cool) {
      s.push({ type: "grid", name: "", schema: [
        { name: "temperature", selector: { entity: { domain: "sensor" } } },
        { name: "temp_label", selector: { text: {} } },
        num("temp_min", -40, 30, 0.5, "°C"), num("temp_max", -40, 30, 0.5, "°C"),
      ] });
      if (t === "fridge_freezer") {
        s.push({ type: "grid", name: "", schema: [
          { name: "temperature_2", selector: { entity: { domain: "sensor" } } },
          { name: "temp2_label", selector: { text: {} } },
          num("temp2_min", -40, 30, 0.5, "°C"), num("temp2_max", -40, 30, 0.5, "°C"),
        ] });
      }
      s.push({ name: "door", selector: { entity: { domain: "binary_sensor" } } });
    }
    s.push({ type: "expandable", name: "advanced", flatten: true, title: de ? "Erweitert" : "Advanced", icon: "mdi:tune", schema: [
      { type: "grid", name: "", schema: [
        { name: "icon", selector: { icon: {} } },
        { name: "color", selector: { text: {} } },
        num("max_power", 10, 5000, 10, "W"),
        num("run_threshold", 0.5, 500, 0.5, "W"),
        ...(dry ? [num("hum_min", 20, 90, 1, "%"), num("hum_max", 20, 90, 1, "%"), num("hum_step", 1, 10, 1, "%")] : cool
          ? [num("alarm_delay", 0, 240, 1, "min"), num("door_delay", 0, 60, 1, "min"),
             num("spoil_temp", 0, 15, 0.5, "°C"), num("thaw_temp", -10, 10, 0.5, "°C"), num("spoil_hours", 0.5, 24, 0.5, "h")]
          : [num("finish_delay", 0, 60, 1, "min"), num("min_run", 0, 60, 1, "min"), num("done_hold", 0, 1440, 5, "min")]),
      ] },
    ] });
    return s;
  }

  _label(s, type) {
    const de = this._de();
    const d = (TYPES[type] || {})[s.name];
    const std = d !== undefined ? (de ? ` (Std. ${d})` : ` (default ${d})`) : "";
    const L = {
      title: ["Titel", "Title"], icon: ["Icon", "Icon"], price: ["Strompreis", "Electricity price"],
      price_entity: ["Strompreis-Entität (optional)", "Price entity (optional)"], columns: ["Spalten", "Columns"],
      history_hours: ["Verlauf (Stunden)", "History (hours)"], show_header: ["Kopfzeile", "Header"],
      show_summary: ["Tagessumme im Kopf", "Daily total in header"], show_chart: ["Tagesverlauf", "Daily chart"],
      show_costs: ["Kosten anzeigen", "Show costs"], show_current: ["Stromstärke anzeigen", "Show current"],
      compact: ["Kompakt", "Compact"], theme: ["Farbschema", "Color scheme"], currency: ["Währung", "Currency"],
      name: ["Name", "Name"], type: ["Gerätetyp", "Appliance type"], power: ["Leistung (W) – Pflicht", "Power (W) – required"],
      current: ["Stromstärke (A)", "Current (A)"], energy: ["Energiezähler (kWh, optional)", "Energy meter (kWh, optional)"],
      temperature: ["Temperatursensor", "Temperature sensor"], temp_label: ["Bezeichnung", "Label"],
      temp_min: ["Min. Temperatur", "Min temperature"], temp_max: ["Max. Temperatur", "Max temperature"],
      temperature_2: ["Temperatursensor 2 (Gefrierteil)", "Temperature sensor 2 (freezer)"], temp2_label: ["Bezeichnung 2", "Label 2"],
      temp2_min: ["Min. Temperatur 2", "Min temperature 2"], temp2_max: ["Max. Temperatur 2", "Max temperature 2"],
      door: ["Türkontakt (optional)", "Door contact (optional)"], color: ["Akzentfarbe (z. B. #29b6f6)", "Accent colour (e.g. #29b6f6)"],
      max_power: ["Max. Leistung Gauge", "Gauge max power"], run_threshold: ["Laufschwelle", "Running threshold"],
      finish_delay: ["Fertig nach Pause von", "Done after pause of"], min_run: ["Mindestlaufzeit", "Minimum run time"],
      done_hold: ["„Fertig“ anzeigen für", "Show “done” for"], alarm_delay: ["Alarm nach", "Alarm after"],
      door_delay: ["Türalarm nach", "Door alarm after"],
      auto_detect: ["Strom/Spannung/Umgebung automatisch von der Steckdose", "Current/voltage/ambient from the plug automatically"],
      humidifier: ["Entfeuchter (humidifier)", "Dehumidifier (humidifier)"], humidity: ["Luftfeuchte-Sensor", "Humidity sensor"],
      fan: ["Lüfter", "Fan"], tank: ["Tank voll (binary_sensor)", "Tank full (binary_sensor)"], status_entity: ["Status-Entität", "Status entity"],
      toggles: ["Schalter / Automationen", "Switches / automations"], hum_min: ["Zielbereich min (ohne Entfeuchter)", "Target min (no humidifier)"],
      hum_max: ["Zielbereich max", "Target max"], hum_step: ["Schrittweite Ziel", "Target step"],
      voltage: ["Spannung (V)", "Voltage (V)"], ambient: ["Umgebungstemp. (z. B. Steckdose)", "Ambient temp. (e.g. plug)"],
      energy_year: ["Jahreszähler (kWh)", "Yearly meter (kWh)"], counter: ["Aktivierungszähler", "Activation counter"],
      switch: ["Schalter / Steckdose", "Switch / plug"], extra_entities: ["Zusätzliche Entitäten", "Extra entities"],
      header_entities: ["Raum-Entitäten im Kopf (Türen, Licht, Temperatur)", "Room entities in header (doors, light, temperature)"], show_shelf: ["Haltbarkeit anzeigen", "Show shelf life"],
      spoil_temp: ["Kühlteil kritisch über", "Fridge critical above"], thaw_temp: ["Gefrierteil aufgetaut über", "Freezer thawed above"],
      spoil_hours: ["Kritisch nach", "Critical after"],
    }[s.name];
    return (L ? L[de ? 0 : 1] : s.name) + std;
  }
}

if (!customElements.get("frigg-appliance-card")) customElements.define("frigg-appliance-card", FriggApplianceCard);
if (!customElements.get("frigg-appliance-card-editor")) customElements.define("frigg-appliance-card-editor", FriggApplianceCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "frigg-appliance-card")) {
  window.customCards.push({
    type: "frigg-appliance-card",
    name: "Frigg Appliance Card",
    description: "Household appliances: fridge & freezer temperatures, washer/dryer cycle-end detection, energy, costs & daily chart",
    preview: true,
    documentationURL: "https://github.com/muhkuh666/Frigg-Appliance-Card",
  });
}
console.info(`%c FRIGG-APPLIANCE-CARD %c v${FRIGG_VERSION} `, "color:#0d2230;background:#4dd0e1;font-weight:700", "color:#4dd0e1;background:#0d2230");
