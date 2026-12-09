/*!
 * casefile.js — 기록물철(철·건) 대장의 편철 적합성 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 기준의 출처는 「공공기록물 관리에 관한 법률」과 같은 법 시행령의 기록물 정리·편철 조항,
 * 국가기록원 「기록물 정리·편철 지침」의 1년 단위 편철·동일 건명·동일 보존기간·동일 접근권한
 * 원칙과 건번호 부여 방식이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

export const AXES = [
  { key: "file", ko: "철번호·철명", en: "File number & title", max: 15 },
  { key: "uniform", ko: "편철 원칙", en: "Uniform filing", max: 15 },
  { key: "sequence", ko: "건번호 연속", en: "Item sequence", max: 15 },
  { key: "item", ko: "건명 규칙", en: "Item titles", max: 15 },
  { key: "retention", ko: "보존기간", en: "Retention value", max: 10 },
  { key: "access", ko: "접근권한·사유", en: "Access & reason", max: 10 },
  { key: "index", ko: "색인어", en: "Index terms", max: 10 },
  { key: "media", ko: "매체", en: "Media", max: 10 },
];

export const RETENTIONS = {
  "1년": { ko: "1년", en: "1 year", en_in: ["1 year", "1 years"] },
  "3년": { ko: "3년", en: "3 years", en_in: ["3 years", "3 year"] },
  "5년": { ko: "5년", en: "5 years", en_in: ["5 years", "5 year"] },
  "10년": { ko: "10년", en: "10 years", en_in: ["10 years", "10 year"] },
  "30년": { ko: "30년", en: "30 years", en_in: ["30 years", "30 year"] },
  "준영구": { ko: "준영구", en: "Semi-permanent", en_in: ["semi-permanent", "semi permanent"] },
  "영구": { ko: "영구", en: "Permanent", en_in: ["permanent"] },
};

export const ACCESS_LEVELS = {
  "공개": { ko: "공개", en: "Open", en_in: ["open"] },
  "부분공개": { ko: "부분공개", en: "Partial", en_in: ["partial"] },
  "비공개": { ko: "비공개", en: "Closed", en_in: ["closed"] },
};

export const MEDIA = {
  "종이": { ko: "종이", en: "Paper", en_in: ["paper"] },
  "전자": { ko: "전자", en: "Electronic", en_in: ["electronic", "digital"] },
  "혼합": { ko: "혼합", en: "Mixed", en_in: ["mixed"] },
  "시청각": { ko: "시청각", en: "Audiovisual", en_in: ["audiovisual", "audio-visual"] },
};

const FILLER = /최종|최종최종|복사본|진짜|수정본|임시|가제|draft|final|copy|temp/i;

const COLS = {
  fileNo: ["철번호", "기록물철번호", "철", "fileno", "file no", "file number"],
  fileTitle: ["철명", "철제목", "기록물철명", "filetitle", "file title"],
  dept: ["생산부서", "부서", "생산과", "dept", "department"],
  year: ["생산연도", "연도", "year"],
  itemNo: ["건번호", "건", "itemno", "item no", "item number"],
  itemTitle: ["건명", "제목", "item", "item title"],
  prod: ["생산일", "생산일자", "date", "produced"],
  retention: ["보존기간", "보존", "retention"],
  access: ["접근권한", "공개여부", "공개구분", "access"],
  reason: ["비공개사유", "사유", "reason"],
  keywords: ["색인어", "주제어", "검색어", "keywords", "index"],
  media: ["매체", "형태", "media", "medium"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const tabs = (line.match(/\t/g) || []).length;
  const commas = (line.match(/,/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function mapHeader(header) {
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = header.findIndex((h, i) => !used.has(i) && aliases.includes(norm(h).toLowerCase()));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.fileNo === undefined && map.itemTitle === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      fileNo: pick("fileNo"),
      fileTitle: pick("fileTitle"),
      dept: pick("dept"),
      year: pick("year"),
      itemNo: pick("itemNo"),
      itemTitle: pick("itemTitle"),
      prodRaw: pick("prod"),
      retentionRaw: pick("retention"),
      accessRaw: pick("access"),
      reason: pick("reason"),
      keywords: pick("keywords"),
      mediaRaw: pick("media"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ──────────────────────────────────────────── */
export function retentionValue(raw) {
  const s = norm(raw).toLowerCase();
  if (!s) return { ok: false, key: "", label: "", reason: "missing" };
  for (const [key, v] of Object.entries(RETENTIONS)) {
    if (v.ko.toLowerCase() === s || v.en.toLowerCase() === s || v.en_in.includes(s)) return { ok: true, key, ...v };
  }
  const compact = s.replace(/\s+/g, "");
  for (const [key, v] of Object.entries(RETENTIONS)) {
    if (v.ko.replace(/\s+/g, "").toLowerCase() === compact) return { ok: true, key, ...v };
  }
  return { ok: false, key: "", label: norm(raw), reason: "invalid" };
}

export function accessValue(raw) {
  const s = norm(raw).toLowerCase();
  if (!s) return { ok: false, key: "", label: "", reason: "missing" };
  for (const [key, v] of Object.entries(ACCESS_LEVELS)) {
    if (v.ko.toLowerCase() === s || v.en.toLowerCase() === s || v.en_in.includes(s)) return { ok: true, key, ...v };
  }
  return { ok: false, key: "", label: norm(raw), reason: "invalid" };
}

export function mediaValue(raw) {
  const s = norm(raw).toLowerCase();
  if (!s) return { ok: false, key: "", label: "", reason: "missing" };
  for (const [key, v] of Object.entries(MEDIA)) {
    if (v.ko.toLowerCase() === s || v.en.toLowerCase() === s || v.en_in.includes(s)) return { ok: true, key, ...v };
  }
  return { ok: false, key: "", label: norm(raw), reason: "invalid" };
}

export function indexTerms(raw) {
  return norm(raw)
    .split(/[,·/;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const FILE_NO = /^(\d{4})-([0-9A-Za-z가-힣]{2,8})-(\d{2,4})$/;

export function parseFileNo(raw) {
  const s = norm(raw).replace(/\s+/g, "");
  if (!s) return { ok: false, reason: "missing", raw: s };
  const m = s.match(FILE_NO);
  if (m) return { ok: true, year: m[1], code: m[2], serial: m[3], raw: s };
  return { ok: false, reason: "shape", raw: s };
}

export function itemNumber(raw) {
  const s = norm(raw).replace(/\s+/g, "");
  if (!s) return { ok: false, reason: "missing", num: null, digits: 0 };
  if (!/^\d+$/.test(s)) return { ok: false, reason: "shape", num: null, digits: 0 };
  return { ok: true, reason: "", num: Number(s), digits: s.length };
}

export function yearOf(row) {
  const s = norm(row.year);
  if (s && /^\d{4}$/.test(s)) return s;
  const f = parseFileNo(row.fileNo);
  return f.ok ? f.year : "";
}

/* ── 판정 ─────────────────────────────────────────────── */
const round1 = (v) => Math.round(v * 10) / 10;

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score) {
  if (score >= 95) return "ready";
  if (score >= 75) return "partial";
  return "poor";
}

export function analyze(text) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;
  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) {
      f = { code, severity, rows: [], data: {} };
      findings.push(f);
    }
    if (row != null && !f.rows.includes(row)) f.rows.push(row);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = (f.data[k] || 0) + v;
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  /* 묶음 — 철번호별 */
  const groups = new Map();
  for (const r of rows) {
    const key = norm(r.fileNo) || `#${r.i}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }

  /* 1 — 철번호·철명 */
  let fileFail = 0;
  const titleCount = new Map();
  for (const [key, items] of groups) {
    const no = parseFileNo(key);
    const titles = new Set(items.map((r) => norm(r.fileTitle)).filter(Boolean));
    const dept = items[0].dept;
    const year = yearOf(items[0]);
    for (const r of items) {
      if (!r.fileNo) { fileFail++; add("file_no_missing", "high", r.i); }
      else if (!no.ok) { fileFail += 0.5; add("file_no_shape", "low", r.i, { sample: r.fileNo }); }
      if (!norm(r.fileTitle)) { fileFail++; add("file_title_missing", "high", r.i); }
      else if (norm(r.fileTitle).length > 60) { fileFail += 0.5; add("file_title_long", "low", r.i, { sample: r.fileTitle }); }
      else if (norm(r.fileTitle).split(",").length >= 4) { fileFail += 0.5; add("file_title_list", "med", r.i, { sample: r.fileTitle }); }
      if (FILLER.test(r.fileTitle)) { fileFail += 0.5; add("file_title_filler", "med", r.i, { sample: r.fileTitle }); }
    }
    if (titles.size > 1) {
      fileFail += items.length;
      for (const r of items) add("file_title_mismatch", "high", r.i, { titles: [...titles] });
    }
    if (titles.size === 1) {
      const t = [...titles][0];
      const sig = `${year}|${dept}|${t}`;
      if (!titleCount.has(sig)) titleCount.set(sig, new Set());
      titleCount.get(sig).add(key);
    }
  }
  for (const [sig, keys] of titleCount) {
    if (keys.size < 2) continue;
    for (const key of keys) {
      const items = groups.get(key) || [];
      fileFail += 1;
      add("file_title_dup", "med", items[0] ? items[0].i : null, { sample: sig.split("|")[2] });
    }
  }

  /* 2 — 편철 원칙 */
  let uniformFail = 0;
  for (const [key, items] of groups) {
    if (items.length < 2) continue;
    const rets = new Set(items.map((r) => retentionValue(r.retentionRaw).key || r.retentionRaw).filter(Boolean));
    if (rets.size > 1) {
      const counts = {};
      for (const r of items) {
        const k = retentionValue(r.retentionRaw).key || r.retentionRaw || "—";
        counts[k] = (counts[k] || 0) + 1;
      }
      const majorKey = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      const majorRow = items.find((r) => (retentionValue(r.retentionRaw).key || r.retentionRaw || "—") === majorKey);
      const majorRaw = majorRow ? majorRow.retentionRaw : majorKey;
      for (const r of items) {
        const k = retentionValue(r.retentionRaw).key || r.retentionRaw || "—";
        if (k !== majorKey) { uniformFail++; add("uniform_retention", "high", r.i, { sample: r.retentionRaw || k, major: majorRaw }); }
      }
    }
    const accs = new Set(items.map((r) => accessValue(r.accessRaw).key || r.accessRaw).filter(Boolean));
    if (accs.size > 1) {
      const counts = {};
      for (const r of items) {
        const k = accessValue(r.accessRaw).key || r.accessRaw || "—";
        counts[k] = (counts[k] || 0) + 1;
      }
      const majorKey = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      const majorRow = items.find((r) => (accessValue(r.accessRaw).key || r.accessRaw || "—") === majorKey);
      const majorRaw = majorRow ? majorRow.accessRaw : majorKey;
      for (const r of items) {
        const k = accessValue(r.accessRaw).key || r.accessRaw || "—";
        if (k !== majorKey) { uniformFail++; add("uniform_access", "high", r.i, { sample: r.accessRaw || k, major: majorRaw }); }
      }
    }
    const years = new Set(items.map((r) => yearOf(r)).filter(Boolean));
    if (years.size > 1) {
      uniformFail += 1;
      add("uniform_year", "med", items[0].i, { years: [...years] });
    }
    const depts = new Set(items.map((r) => norm(r.dept)).filter(Boolean));
    if (depts.size > 1) {
      uniformFail += 1;
      add("uniform_dept", "med", items[0].i, { depts: [...depts] });
    }
  }

  /* 3 — 건번호 연속 */
  let seqFail = 0;
  for (const [key, items] of groups) {
    const nums = [];
    const seen = new Map();
    for (const r of items) {
      const n = itemNumber(r.itemNo);
      if (!n.ok) {
        seqFail++;
        add(n.reason === "missing" ? "item_no_missing" : "item_no_shape", "high", r.i, { sample: r.itemNo });
        continue;
      }
      if (n.digits !== 4) { seqFail += 0.5; add("item_no_width", "low", r.i, { sample: r.itemNo }); }
      if (seen.has(n.num)) { seqFail++; add("item_no_dup", "high", r.i, { sample: r.itemNo }); }
      else seen.set(n.num, r.i);
      nums.push(n.num);
    }
    const uniq = [...new Set(nums)].sort((a, b) => a - b);
    if (uniq.length && uniq[0] !== 1) {
      seqFail++;
      add("item_no_start", "low", items[0].i, { first: uniq[0] });
    }
    for (let k = 1; k < uniq.length; k++) {
      if (uniq[k] !== uniq[k - 1] + 1) {
        seqFail++;
        add("item_no_gap", "med", items[0].i, { from: uniq[k - 1], to: uniq[k] });
      }
    }
  }

  /* 4 — 건명 규칙 */
  let itemFail = 0;
  for (const [key, items] of groups) {
    const seen = new Map();
    for (const r of items) {
      const t = norm(r.itemTitle);
      if (!t) { itemFail++; add("item_title_missing", "high", r.i); continue; }
      if (t.length > 80) { itemFail += 0.5; add("item_title_long", "low", r.i, { sample: t.slice(0, 40) }); }
      if (FILLER.test(t)) { itemFail += 0.5; add("item_title_filler", "med", r.i, { sample: t }); }
      if (seen.has(t)) { itemFail++; add("item_title_dup", "med", r.i, { sample: t }); }
      else seen.set(t, r.i);
    }
  }

  /* 5 — 보존기간 값 */
  let retentionFail = 0;
  for (const r of rows) {
    const v = retentionValue(r.retentionRaw);
    if (!v.ok) {
      retentionFail++;
      add(v.reason === "missing" ? "retention_missing" : "retention_invalid", "high", r.i, { sample: r.retentionRaw });
    }
  }

  /* 6 — 접근권한·사유 */
  let accessFail = 0;
  for (const r of rows) {
    const v = accessValue(r.accessRaw);
    if (!v.ok) {
      accessFail++;
      add(v.reason === "missing" ? "access_missing" : "access_invalid", "med", r.i, { sample: r.accessRaw });
      continue;
    }
    if (v.key !== "공개" && !norm(r.reason)) { accessFail++; add("access_reason_missing", "med", r.i, { sample: r.accessRaw || v.ko }); }
  }

  /* 7 — 색인어 */
  let indexFail = 0;
  for (const r of rows) {
    const terms = indexTerms(r.keywords);
    if (!terms.length) { indexFail++; add("index_missing", "med", r.i); }
    else if (terms.length > 5) { indexFail += 0.5; add("index_many", "low", r.i, { n: terms.length }); }
    else if (terms.length === 1) { indexFail += 0.5; add("index_few", "low", r.i, { sample: terms[0] }); }
  }

  /* 8 — 매체 */
  let mediaFail = 0;
  for (const [key, items] of groups) {
    for (const r of items) {
      const v = mediaValue(r.mediaRaw);
      if (!v.ok) {
        mediaFail++;
        add(v.reason === "missing" ? "media_missing" : "media_invalid", "med", r.i, { sample: r.mediaRaw });
      }
    }
    if (items.length > 1) {
      const kinds = new Set(items.map((r) => mediaValue(r.mediaRaw).key).filter(Boolean));
      if (kinds.size > 1 && !kinds.has("혼합")) {
        mediaFail++;
        const raws = [...new Set(items.map((r) => r.mediaRaw).filter(Boolean))];
        add("media_mixed", "med", items[0].i, { kinds: raws });
      }
    }
  }

  /* 축 점수 */
  const n = Math.max(1, rows.length);
  const nf = Math.max(1, groups.size * 2);
  const den = { file: n, uniform: nf, sequence: nf, item: n, retention: n, access: n, index: n, media: nf };
  const fail = {
    file: fileFail, uniform: uniformFail, sequence: seqFail, item: itemFail,
    retention: retentionFail, access: accessFail, index: indexFail, media: mediaFail,
  };
  const axes = {};
  for (const a of AXES) {
    const ratio = Math.min(1, fail[a.key] / den[a.key]);
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 철별·행별 점수 */
  const files = [];
  const rowScore = [];
  for (const [key, items] of groups) {
    const no = parseFileNo(key);
    const first = items[0];
    let lost = 0;
    const titles = new Set(items.map((r) => norm(r.fileTitle)).filter(Boolean));
    if (!first.fileNo) lost += 15;
    else if (!no.ok) lost += 5;
    if (titles.size > 1) lost += 15;
    if (FILLER.test(first.fileTitle) || items.some((r) => FILLER.test(r.fileTitle))) lost += 5;
    let itemLost = 0;
    for (const r of items) {
      let l = 0;
      const rv = retentionValue(r.retentionRaw);
      const av = accessValue(r.accessRaw);
      const mv = mediaValue(r.mediaRaw);
      const iv = itemNumber(r.itemNo);
      if (!norm(r.itemTitle)) l += 8;
      if (FILLER.test(r.itemTitle)) l += 4;
      if (!iv.ok) l += 6;
      else if (iv.digits !== 4) l += 2;
      if (!rv.ok) l += 6;
      if (!av.ok) l += 4;
      else if (av.key !== "공개" && !norm(r.reason)) l += 3;
      const terms = indexTerms(r.keywords);
      if (!terms.length) l += 3;
      else if (terms.length === 1 || terms.length > 5) l += 1.5;
      if (!mv.ok) l += 3;
      if (titles.size > 1) l += 6;
      itemLost += Math.min(100, l);
    }
    const ids = new Set(items.map((r) => r.i));
    const codes = new Set(findings.filter((f) => f.rows.some((i) => ids.has(i))).map((f) => f.code));
    const penalty = Math.min(35,
      (codes.has("file_title_mismatch") ? 15 : 0) +
      (codes.has("file_title_list") ? 8 : 0) +
      (codes.has("file_title_filler") ? 4 : 0) +
      (codes.has("file_title_dup") ? 8 : 0) +
      (codes.has("file_no_shape") ? 8 : 0) +
      (codes.has("uniform_retention") ? 10 : 0) +
      (codes.has("uniform_access") ? 10 : 0) +
      (codes.has("media_mixed") ? 8 : 0) +
      (codes.has("retention_invalid") ? 8 : 0) +
      (codes.has("access_invalid") ? 4 : 0) +
      (codes.has("index_missing") ? 3 : 0));
    const avg = itemLost / Math.max(1, items.length);
    const fileScore = Math.max(0, round1(100 - avg - penalty));
    files.push({
      key, no: first.fileNo, title: first.fileTitle || `#${first.i}`,
      dept: first.dept, year: yearOf(first), count: items.length,
      retention: first.retentionRaw, access: first.accessRaw,
      score: fileScore, rows: items.map((r) => r.i),
    });
    for (const r of items) {
      const l = Math.min(100, Math.round((itemLost / items.length) * 10) / 10);
      rowScore.push({ i: r.i, title: r.itemTitle || `#${r.i}`, score: Math.max(0, round1(100 - l)), lost: round1(l) });
    }
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const stats = {
    rows: rows.length,
    files: files.length,
    uniform: [...groups.values()].filter((items) => {
      const rets = new Set(items.map((r) => retentionValue(r.retentionRaw).key || r.retentionRaw).filter(Boolean));
      const accs = new Set(items.map((r) => accessValue(r.accessRaw).key || r.accessRaw).filter(Boolean));
      return items.length < 2 || (rets.size <= 1 && accs.size <= 1);
    }).length,
    consecutive: [...groups.values()].filter((items) => {
      const nums = items.map((r) => itemNumber(r.itemNo)).filter((x) => x.ok).map((x) => x.num).sort((a, b) => a - b);
      return nums.length === items.length && nums.every((v, idx) => v === idx + 1);
    }).length,
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: files.slice().sort((a, b) => a.score - b.score)[0] || null,
    avgFile: round1(files.reduce((s, x) => s + x.score, 0) / Math.max(1, files.length)),
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  files.sort((a, b) => a.key.localeCompare(b.key));
  rowScore.sort((a, b) => a.i - b.i);

  return {
    ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings,
    rows, files, rowScore, stats, ruleDate: RULE_DATE, version: VERSION,
  };
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "File no.", "File title", "Department", "Year", "Item no.", "Item title", "Retention", "Access", "Media", "File score"]
    : ["행", "철번호", "철명", "생산부서", "생산연도", "건번호", "건명", "보존기간", "접근권한", "매체", "철 점수"];
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const file = r.files.find((f) => f.rows.includes(row.i)) || { score: 0 };
    const cells = [
      String(row.i), row.fileNo, row.fileTitle, row.dept, row.year, row.itemNo, row.itemTitle,
      row.retentionRaw, row.accessRaw, row.mediaRaw, file.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
