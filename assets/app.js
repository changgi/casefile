/*!
 * app.js — Casefile 화면. 셈은 casefile.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, AXES, VERSION, RULE_DATE, RETENTIONS, ACCESS_LEVELS } from "./casefile.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let codeFilter = "all";

const d1 = (v) => Number(v).toFixed(1);

const FILE_CODES = ["file_no_missing", "file_no_shape", "file_title_missing", "file_title_long", "file_title_list", "file_title_filler", "file_title_mismatch", "file_title_dup"];
const SEQ_CODES = ["item_no_missing", "item_no_shape", "item_no_width", "item_no_dup", "item_no_start", "item_no_gap"];
const ITEM_CODES = ["item_title_missing", "item_title_long", "item_title_filler", "item_title_dup"];

const T = {
  ko: {
    ready: (s) => `건 ${NF.format(s.stats.rows)}건 · 철 ${NF.format(s.stats.files)}개 · 건번호 연속 ${NF.format(s.stats.consecutive)}철 · 보존기간 한 값 ${NF.format(s.stats.uniform)}철 · 규칙 ${s.ruleDate}`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 철번호(또는 건명) 열을 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 철 못과 실물을 눈으로 확인하는 몫입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      file_no_missing: { title: () => "철번호가 없습니다", text: (d) => `${NF.format(d.n)}건에 철번호가 없습니다. 철번호가 없으면 건을 철로 묶을 수 없습니다.` },
      file_no_shape: { title: () => "철번호 형식이 다릅니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 2025-기록-001처럼 연도-부서코드-일련번호로 적으세요.` },
      file_title_missing: { title: () => "철명이 없습니다", text: (d) => `${NF.format(d.n)}건에 철명이 없습니다. 철 하나에 철명 하나가 필요합니다.` },
      file_title_long: { title: () => "철명이 너무 깁니다", text: (d) => `${NF.format(d.n)}건의 철명이 60자를 넘습니다: “${d.sample || "—"}”. 목록에서 한 줄에 보이도록 줄이세요.` },
      file_title_list: { title: () => "철명이 건명 나열입니다", text: (d) => `${NF.format(d.n)}건의 철명이 쉼표로 네 가지 이상을 나열합니다: “${d.sample || "—"}”. 철명은 업무 기능 하나로 적으세요.` },
      file_title_filler: { title: () => "철명에 표지어가 있습니다", text: (d) => `${NF.format(d.n)}건의 철명에 “최종”·“복사본” 같은 말이 있습니다: “${d.sample || "—"}”.` },
      file_title_mismatch: { title: () => "한 철에 철명이 둘입니다", text: (d) => `${NF.format(d.n)}건이 같은 철번호를 쓰면서 철명이 다릅니다: ${(d.titles || []).join(" / ")}.` },
      file_title_dup: { title: () => "같은 철명이 두 철에 있습니다", text: (d) => `“${d.sample || "—"}” 철명이 같은 연도·부서에서 두 번 나옵니다. 어느 쪽이 맞는지 확인하세요.` },
      uniform_retention: { title: () => "한 철에 보존기간이 섞였습니다", text: (d) => `${NF.format(d.n)}건이 철의 보존기간(${d.major || "—"})과 다른 “${d.sample || "—"}”입니다. 보존기간이 다르면 철을 나눠야 합니다.` },
      uniform_access: { title: () => "한 철에 접근권한이 섞였습니다", text: (d) => `${NF.format(d.n)}건이 철의 접근권한(${d.major || "—"})과 다른 “${d.sample || "—"}”입니다. 접근권한이 다르면 철을 나눠야 합니다.` },
      uniform_year: { title: () => "한 철에 생산연도가 섞였습니다", text: (d) => `철 하나에 ${(d.years || []).join("·")}년 기록물이 함께 있습니다. 철은 1년 단위로 묶습니다.` },
      uniform_dept: { title: () => "한 철에 생산부서가 섞였습니다", text: (d) => `철 하나에 ${(d.depts || []).join("·")} 기록물이 함께 있습니다. 생산부서가 다르면 철을 나누세요.` },
      item_no_missing: { title: () => "건번호가 없습니다", text: (d) => `${NF.format(d.n)}건에 건번호가 없습니다. 0001부터 붙이세요.` },
      item_no_shape: { title: () => "건번호가 숫자가 아닙니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 숫자만 씁니다.` },
      item_no_width: { title: () => "건번호 자릿수가 모자랍니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 네 자리(0001)로 맞추세요.` },
      item_no_dup: { title: () => "건번호가 겹칩니다", text: (d) => `${NF.format(d.n)}건이 같은 건번호를 씁니다.` },
      item_no_start: { title: () => "건번호가 0001에서 시작하지 않습니다", text: (d) => `철의 첫 건번호가 ${d.first || "—"}입니다. 0001부터 시작해야 합니다.` },
      item_no_gap: { title: () => "건번호가 중간에 빠졌습니다", text: (d) => `건번호 ${d.from || "—"} 다음이 ${d.to || "—"}입니다. 빠진 번호의 건이 있는지 확인하세요.` },
      item_title_missing: { title: () => "건명이 없습니다", text: (d) => `${NF.format(d.n)}건에 건명이 없습니다.` },
      item_title_long: { title: () => "건명이 너무 깁니다", text: (d) => `${NF.format(d.n)}건의 건명이 80자를 넘습니다: “${d.sample || "—"}”.` },
      item_title_filler: { title: () => "건명에 표지어가 있습니다", text: (d) => `${NF.format(d.n)}건의 건명에 “최종”·“복사본” 같은 말이 있습니다: “${d.sample || "—"}”.` },
      item_title_dup: { title: () => "한 철에 같은 건명이 있습니다", text: (d) => `${NF.format(d.n)}건이 같은 건명을 씁니다: “${d.sample || "—"}”. 어느 것이 어떤 건인지 알 수 없습니다.` },
      retention_missing: { title: () => "보존기간이 비었습니다", text: (d) => `${NF.format(d.n)}건에 보존기간이 없습니다.` },
      retention_invalid: { title: () => "보존기간 값이 아닙니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 1년·3년·5년·10년·30년·준영구·영구 가운데 하나여야 합니다.` },
      access_missing: { title: () => "접근권한이 비었습니다", text: (d) => `${NF.format(d.n)}건에 접근권한이 없습니다. 공개·부분공개·비공개 가운데 하나를 적으세요.` },
      access_invalid: { title: () => "접근권한 값이 아닙니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 공개·부분공개·비공개 가운데 하나여야 합니다.` },
      access_reason_missing: { title: () => "비공개 사유가 없습니다", text: (d) => `${NF.format(d.n)}건이 ${d.sample || "비공개"}인데 사유가 비었습니다. 근거 조항을 적으세요.` },
      index_missing: { title: () => "색인어가 없습니다", text: (d) => `${NF.format(d.n)}건에 색인어가 없습니다. 검색할 때 찾을 수 없습니다.` },
      index_few: { title: () => "색인어가 하나입니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}” 하나만 있습니다. 두세 개를 권합니다.` },
      index_many: { title: () => "색인어가 다섯을 넘습니다", text: (d) => `${NF.format(d.n)}건에 색인어가 다섯 개를 넘습니다. 정말 찾을 말만 남기세요.` },
      media_missing: { title: () => "매체가 비었습니다", text: (d) => `${NF.format(d.n)}건에 매체가 없습니다. 종이·전자·혼합·시청각 가운데 하나를 적으세요.` },
      media_invalid: { title: () => "매체 값이 아닙니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”입니다. 종이·전자·혼합·시청각 가운데 하나여야 합니다.` },
      media_mixed: { title: () => "한 철에 매체가 섞였습니다", text: (d) => `철 하나에 ${(d.kinds || []).join("·")} 기록물이 함께 있습니다. 매체가 다르면 철을 나누세요.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 철 못과 실물을 눈으로 확인하는 몫입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      file: "철번호를 연도-부서코드-일련번호로 맞추고, 철명을 업무 기능 하나로 적습니다.",
      uniform: "보존기간·접근권한·생산연도가 다른 건은 철을 나눕니다.",
      sequence: "건번호를 0001부터 빠짐없이 다시 매기고, 네 자리로 맞춥니다.",
      item: "건명에서 “최종”·“복사본”을 빼고, 같은 건명이 없도록 구분해 적습니다.",
      retention: "보존기간을 1년·3년·5년·10년·30년·준영구·영구 가운데 하나로 적습니다.",
      access: "공개·부분공개·비공개를 적고, 비공개·부분공개는 근거 조항을 남깁니다.",
      index: "색인어를 두세 개 적고, 한 철에서 같은 말을 씁니다.",
      media: "매체를 하나로 적고, 종이와 전자가 섞이면 철을 나눕니다.",
    },
    report: (r) => [
      `기록물 ${NF.format(r.stats.rows)}건, 철 ${NF.format(r.stats.files)}개를 철번호·철명·편철 원칙·건번호·건명·보존기간·접근권한·색인어·매체의 여덟 신호, 규칙 ${r.ruleDate}에 견주었습니다.`,
      `건번호가 0001부터 빠짐없이 이어지는 철은 ${NF.format(r.stats.consecutive)}개, 보존기간과 접근권한이 한 값으로 모인 철은 ${NF.format(r.stats.uniform)}개입니다.`,
      `지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이고, 철 평균은 ${d1(r.stats.avgFile)}점입니다.`,
      `판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      "이 도구는 대장에 적힌 값만 봅니다. 실제 편철 순서와 철 못, 종이 문서의 물리적 상태, 이관 목록과 실물의 일치, 비공개 사유의 타당성은 확인하지 못합니다. 기준은 「공공기록물 관리에 관한 법률」과 같은 법 시행령의 기록물 정리·편철 조항, 국가기록원 「기록물 정리·편철 지침」입니다.",
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 2MB를 넘습니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}철`,
    identNote: (n) => `${NF.format(n)}철`,
    identEmpty: "조건에 맞는 철이 없습니다.",
    identHint: (n) => (n ? `${NF.format(n)}개 철을 보여 줍니다. 판정 칸이 “확인”이면 그 철의 철명·건번호·건명 가운데 하나가 어긋났습니다.` : "—"),
    band: {
      ready: "그대로 이관해도 되는 대장 — 남은 것은 실물 확인",
      partial: "손볼 철이 있는 대장 — 점수가 낮은 철부터",
      poor: "먼저 고칠 곳이 많은 대장 — 철명과 편철 원칙",
    },
    verdict: { ok: "정상", check: "확인" },
    fileFlag: { file: "철명", sequence: "건번호", item: "건명" },
  },
  en: {
    ready: (s) => `${NF.format(s.stats.rows)} items · ${NF.format(s.stats.files)} files · consecutive numbering ${NF.format(s.stats.consecutive)} · one retention value ${NF.format(s.stats.uniform)} · rules ${s.ruleDate}`,
    empty: "Waiting for a register.",
    noDoc: "No register to judge.",
    badHeader: "No file number (or item title) column was found in the header. Put the column names on the first line.",
    emptyTable: "The register has no readable row.",
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was flagged. What remains is checking the binder and the physical records by eye.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      file_no_missing: { title: () => "No file number", text: (d) => `${NF.format(d.n)} items have no file number. Without one, an item cannot be grouped into a file.` },
      file_no_shape: { title: () => "The file number format differs", text: (d) => `${NF.format(d.n)} items read “${d.sample || "—"}”. Write it as year-department-serial, like 2025-REC-001.` },
      file_title_missing: { title: () => "No file title", text: (d) => `${NF.format(d.n)} items have no file title. Each file needs one title.` },
      file_title_long: { title: () => "The file title is too long", text: (d) => `${NF.format(d.n)} titles run past 60 characters: “${d.sample || "—"}”.` },
      file_title_list: { title: () => "The file title lists item titles", text: (d) => `${NF.format(d.n)} titles list four or more things with commas: “${d.sample || "—"}”. A file title names one function.` },
      file_title_filler: { title: () => "The file title carries a filler word", text: (d) => `${NF.format(d.n)} titles contain “final” or “copy”: “${d.sample || "—"}”.` },
      file_title_mismatch: { title: () => "One file has two titles", text: (d) => `${NF.format(d.n)} items share a file number but not a title: ${(d.titles || []).join(" / ")}.` },
      file_title_dup: { title: () => "The same title in two files", text: (d) => `“${d.sample || "—"}” appears in two files of the same year and department. Check which is right.` },
      uniform_retention: { title: () => "Retention is mixed inside a file", text: (d) => `Retention is mixed: ${NF.format(d.n)} items carry “${d.sample || "—"}” while the file is ${d.major || "—"}. A different retention belongs in another file.` },
      uniform_access: { title: () => "Access is mixed inside a file", text: (d) => `Access is mixed: ${NF.format(d.n)} items carry “${d.sample || "—"}” while the file is ${d.major || "—"}. A different access level belongs in another file.` },
      uniform_year: { title: () => "Production years are mixed", text: (d) => `One file holds records from ${(d.years || []).join(", ")}. A file covers one year.` },
      uniform_dept: { title: () => "Departments are mixed", text: (d) => `One file holds records from ${(d.depts || []).join(", ")}. Split the file by department.` },
      item_no_missing: { title: () => "No item number", text: (d) => `${NF.format(d.n)} items have no item number. Start at 0001.` },
      item_no_shape: { title: () => "The item number is not a number", text: (d) => `${NF.format(d.n)} items read “${d.sample || "—"}”. Use digits only.` },
      item_no_width: { title: () => "The item number is too short", text: (d) => `${NF.format(d.n)} items read “${d.sample || "—"}”. Pad to four digits (0001).` },
      item_no_dup: { title: () => "Item numbers overlap", text: (d) => `${NF.format(d.n)} items share one number.` },
      item_no_start: { title: () => "Numbering does not start at 0001", text: (d) => `The first item number is ${d.first || "—"}. It must start at 0001.` },
      item_no_gap: { title: () => "A number is missing", text: (d) => `After ${d.from || "—"} comes ${d.to || "—"}. Check whether the missing item exists.` },
      item_title_missing: { title: () => "No item title", text: (d) => `${NF.format(d.n)} items have no title.` },
      item_title_long: { title: () => "The item title is too long", text: (d) => `${NF.format(d.n)} titles run past 80 characters: “${d.sample || "—"}”.` },
      item_title_filler: { title: () => "The item title carries a filler word", text: (d) => `${NF.format(d.n)} titles contain “final” or “copy”: “${d.sample || "—"}”.` },
      item_title_dup: { title: () => "Two items share a title", text: (d) => `${NF.format(d.n)} items share the title “${d.sample || "—"}”. Which is which cannot be told.` },
      retention_missing: { title: () => "No retention value", text: (d) => `${NF.format(d.n)} items have no retention.` },
      retention_invalid: { title: () => "Not a retention value", text: (d) => `${NF.format(d.n)} items say “${d.sample || "—"}”. Use 1, 3, 5, 10 or 30 years, semi-permanent or permanent.` },
      access_missing: { title: () => "No access level", text: (d) => `${NF.format(d.n)} items have no access. Write open, partial or closed.` },
      access_invalid: { title: () => "Not an access level", text: (d) => `${NF.format(d.n)} items say “${d.sample || "—"}”. Use open, partial or closed.` },
      access_reason_missing: { title: () => "No reason for restricting access", text: (d) => `Items marked ${d.sample || "restricted"}: ${NF.format(d.n)} of them give no reason. Cite the provision.` },
      index_missing: { title: () => "No index terms", text: (d) => `${NF.format(d.n)} items have no index terms. They cannot be found by search.` },
      index_few: { title: () => "Only one index term", text: (d) => `${NF.format(d.n)} items have only “${d.sample || "—"}”. Two or three are recommended.` },
      index_many: { title: () => "More than five index terms", text: (d) => `${NF.format(d.n)} items carry more than five terms. Keep the ones people will search.` },
      media_missing: { title: () => "No media", text: (d) => `${NF.format(d.n)} items have no media. Write paper, electronic, mixed or audiovisual.` },
      media_invalid: { title: () => "Not a media value", text: (d) => `${NF.format(d.n)} items say “${d.sample || "—"}”. Use paper, electronic, mixed or audiovisual.` },
      media_mixed: { title: () => "Media are mixed inside a file", text: (d) => `One file holds ${(d.kinds || []).join(" and ")}. Different media belong in separate files.` },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is checking the binder and the physical records by eye.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      file: "Make the file number year-department-serial and give the file one functional title.",
      uniform: "Move items with a different retention, access or year into their own file.",
      sequence: "Renumber items from 0001 without gaps, in four digits.",
      item: "Drop “final” and “copy” from titles, and make each title distinct.",
      retention: "Write the retention as 1, 3, 5, 10 or 30 years, semi-permanent or permanent.",
      access: "Write open, partial or closed, and cite the provision for restricted items.",
      index: "Give two or three index terms, and keep them consistent within a file.",
      media: "Write one medium, and split the file when paper and electronic are mixed.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} records in ${NF.format(r.stats.files)} files were judged on file number and title, uniform filing, item numbering, item titles, retention, access, index terms and media against eight signals, rules ${r.ruleDate}.`,
      `${NF.format(r.stats.consecutive)} files number their items from 0001 without gaps, and ${NF.format(r.stats.uniform)} files hold a single retention value and access level.`,
      `${NF.format(r.stats.findings)} kinds of finding were raised (${NF.format(r.stats.highCount)} high, ${NF.format(r.stats.medCount)} medium, ${NF.format(r.stats.lowCount)} low); the average file scores ${d1(r.stats.avgFile)}.`,
      `The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      "This tool sees only the values written in the register. It cannot see the actual filing order and binder, the physical condition of paper records, whether the transfer list matches the boxes, or whether a restriction reason is valid. The rules follow the Public Records Management Act and its decree on arrangement and filing, and the National Archives' filing guidance.",
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} files`,
    identNote: (n) => `${NF.format(n)} files`,
    identEmpty: "No file matches the filter.",
    identHint: (n) => (n ? `${NF.format(n)} files shown. A verdict of “check” means one of the title, numbering or item titles is wrong in that file.` : "—"),
    band: {
      ready: "A register fit to transfer as it is — what remains is the physical check",
      partial: "Files to work on — start with the lowest score",
      poor: "Many places to fix first — titles and filing rules",
    },
    verdict: { ok: "ok", check: "check" },
    fileFlag: { file: "title", sequence: "numbering", item: "item titles" },
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-rows"]) $(id).textContent = "0";
  for (const id of ["#k-avg", "#k-worst", "#k-flagged"]) $(id).textContent = "—";
  for (const id of ["#axis-bars", "#findings", "#row-chart", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#map-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#ident-hint").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value, {});
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader;
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderFileChart(r);
  renderFileTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderFileChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.files);
  for (const file of r.files) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = file.score >= 90 ? "ok" : file.score >= 75 ? "watch" : "tight";
    el.title = `${file.no || file.key} ${file.title}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = file.no && file.no.length <= 14 ? file.no : String(file.rows[0]).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, file.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(file.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.files);
  $("#k-avg").textContent = d1(r.stats.avgFile);
  const worst = r.stats.worst;
  $("#k-worst").textContent = worst ? `${d1(worst.score)}` : "—";
  $("#k-worst").title = worst ? `${worst.no || ""} ${worst.title}` : "";
  $("#k-flagged").textContent = NF.format(r.files.filter((x) => x.score < 90).length);
}

function fileFlags(r, file) {
  const set = new Set(file.rows);
  const has = (codes) => r.findings.some((f) => codes.includes(f.code) && f.rows.some((i) => set.has(i)));
  return { file: has(FILE_CODES), sequence: has(SEQ_CODES), item: has(ITEM_CODES) };
}

function renderFileTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const files = r.files.filter((file) => {
    if (codeFilter === "all") return true;
    return Boolean(fileFlags(r, file)[codeFilter]);
  });
  $("#ident-note").textContent = t.identNote(files.length);
  $("#ident-hint").textContent = t.identHint(files.length);
  if (!files.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = t.identEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const file of files) {
    const flags = fileFlags(r, file);
    const verdict = flags.file || flags.sequence || flags.item ? "check" : "ok";
    const cells = [
      [file.no || `#${file.key}`, flags.file ? "bad" : ""],
      [file.title, flags.file ? "bad" : ""],
      [NF.format(file.count), ""],
      [file.retention || "—", ""],
      [file.access || "—", ""],
      [t.verdict[verdict], verdict === "ok" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[s.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-bad").addEventListener("click", () => useSample("bad"));
  $("#sample-bad-2").addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2[data-code]").forEach((b) => {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      $$(".seg2[data-code]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFileTable(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Records file verdict — Casefile" : "기록물철 편철 판정 — Casefile"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("casefile-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("casefile-register.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("bad", false);
