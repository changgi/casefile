import { describe, it, expect } from "vitest";
import {
  analyze, parseCsvLine, parseTable, parseFileNo, retentionValue, accessValue,
  mediaValue, indexTerms, itemNumber, gradeOf, toCsv, AXES, RETENTIONS, ACCESS_LEVELS, VERSION,
} from "../assets/casefile.js";
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const run = (t) => analyze(t);

describe("CSV 읽기", () => {
  it("쉼표와 따옴표를 읽는다", () => {
    expect(parseCsvLine('"2025년 기록물 평가, 폐기",0001,평가 계획', ",")).toEqual([
      "2025년 기록물 평가, 폐기", "0001", "평가 계획",
    ]);
  });
  it("탭을 구분자로 알아본다", () => {
    const t = parseTable("철번호\t건명\n2025-기록-001\t계획");
    expect(t.delim).toBe("\t");
    expect(t.rows[0].fileNo).toBe("2025-기록-001");
  });
  it("머리글이 없으면 header 오류", () => {
    expect(parseTable("가,나,다\n1,2,3").error).toBe("header");
  });
  it("빈 입력은 empty 오류", () => {
    expect(parseTable("  ").error).toBe("empty");
  });
  it("열 이름이 조금 달라도 찾는다", () => {
    const t = parseTable("철,철명,건,보존\n2025-기록-001,계획,0001,3년");
    expect(t.rows[0].fileTitle).toBe("계획");
    expect(t.rows[0].itemNo).toBe("0001");
  });
});

describe("철번호", () => {
  it("연도-부서-일련을 나눈다", () => {
    const f = parseFileNo("2025-기록-001");
    expect(f.ok).toBe(true);
    expect(f.year).toBe("2025");
    expect(f.serial).toBe("001");
  });
  it("영문 코드도 받는다", () => {
    expect(parseFileNo("2025-REC-001").ok).toBe(true);
  });
  it("형식이 다르면 shape", () => {
    expect(parseFileNo("2025-4-1").reason).toBe("shape");
    expect(parseFileNo("").reason).toBe("missing");
  });
});

describe("값 해석", () => {
  it("보존기간", () => {
    expect(retentionValue("3년").key).toBe("3년");
    expect(retentionValue("준영구").key).toBe("준영구");
    expect(retentionValue("3 years").key).toBe("3년");
    expect(retentionValue("10년 후").ok).toBe(false);
    expect(retentionValue("").reason).toBe("missing");
    expect(Object.keys(RETENTIONS)).toHaveLength(7);
  });
  it("접근권한", () => {
    expect(accessValue("공개").key).toBe("공개");
    expect(accessValue("Closed").key).toBe("비공개");
    expect(accessValue("일부공개").reason).toBe("invalid");
    expect(Object.keys(ACCESS_LEVELS)).toHaveLength(3);
  });
  it("매체", () => {
    expect(mediaValue("전자").key).toBe("전자");
    expect(mediaValue("paper").key).toBe("종이");
    expect(mediaValue("마이크로필름").reason).toBe("invalid");
  });
  it("건번호", () => {
    expect(itemNumber("0003").num).toBe(3);
    expect(itemNumber("3").digits).toBe(1);
    expect(itemNumber("03-1").reason).toBe("shape");
    expect(itemNumber("").reason).toBe("missing");
  });
  it("색인어를 나눈다", () => {
    expect(indexTerms("교육·계획")).toHaveLength(2);
    expect(indexTerms("")).toHaveLength(0);
  });
});

describe("표본 판정", () => {
  it("손볼 곳이 많은 대장은 63.4 C", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.score).toBe(63.4);
    expect(r.grade).toBe("C");
    expect(r.stats.rows).toBe(12);
    expect(r.stats.files).toBe(3);
    expect(r.stats.findings).toBe(15);
    expect(r.stats.highCount).toBe(4);
    expect(r.stats.medCount).toBe(8);
    expect(r.stats.lowCount).toBe(3);
  });
  it("한 철에 철명이 둘이면 높음", () => {
    const r = run(SAMPLE_BAD_KO);
    const f = r.findings.find((x) => x.code === "file_title_mismatch");
    expect(f.severity).toBe("high");
    expect(f.rows).toEqual([6, 7, 8, 9]);
  });
  it("편철 원칙이 무너진 철을 센다", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.stats.uniform).toBe(0);
    expect(r.stats.consecutive).toBe(2);
  });
  it("철 점수는 최저 56.5", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.stats.worst.score).toBe(56.5);
    expect(r.stats.avgFile).toBe(68.7);
    expect(r.files.every((f) => f.score < 90)).toBe(true);
  });
  it("원칙을 지킨 대장은 100.0 A+", () => {
    const r = run(SAMPLE_CLEAN_KO);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.findings).toHaveLength(0);
    expect(r.band).toBe("ready");
    expect(r.files.every((f) => f.score === 100)).toBe(true);
  });
  it("영문 표본도 같은 판정", () => {
    expect(run(SAMPLE_BAD_EN).score).toBe(63.4);
    expect(run(SAMPLE_BAD_EN).stats.findings).toBe(15);
    expect(run(SAMPLE_CLEAN_EN).score).toBe(100);
  });
  it("여덟 신호의 합이 100", () => {
    expect(AXES.reduce((s, a) => s + a.max, 0)).toBe(100);
    expect(AXES).toHaveLength(8);
  });
  it("지적은 높음부터 정렬된다", () => {
    const r = run(SAMPLE_BAD_KO);
    const rank = { high: 0, med: 1, low: 2 };
    const seq = r.findings.map((f) => rank[f.severity]);
    expect(seq).toEqual([...seq].sort((a, b) => a - b));
  });
});

describe("등급과 내보내기", () => {
  it("등급 경계", () => {
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(85)).toBe("A");
    expect(gradeOf(75)).toBe("B");
    expect(gradeOf(60)).toBe("C");
    expect(gradeOf(59.9)).toBe("D");
  });
  it("CSV 머리글과 행 수", () => {
    const csv = toCsv(run(SAMPLE_BAD_KO), "ko");
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(13);
    expect(lines[0]).toContain("철번호");
    expect(lines[0]).toContain("철 점수");
  });
  it("영문 CSV", () => {
    expect(toCsv(run(SAMPLE_CLEAN_EN), "en").split("\n")[0]).toContain("File no.");
  });
  it("버전", () => {
    expect(VERSION).toBe("1.0.0");
  });
});
