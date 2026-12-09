/* 표본 기록물철 대장 — 모두 가상 기관(한빛공원관리공단 기록관)의 가상 기록물입니다. */

const BAD_KO = `철번호,철명,생산부서,생산연도,건번호,건명,생산일,보존기간,접근권한,비공개사유,색인어,매체
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0001,2025년 기록관리 기본교육 계획,2025-01-14,3년,공개,,교육·계획,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0002,"기록관리 기본교육 계획(최종)",2025-03-04,3년,공개,,교육·계획,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0004,2025년 심화교육 결과 보고,2025-06-18,5년,비공개,,,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0005,2025년 심화교육 결과 보고,2025-06-18,3년,공개,,교육·결과,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0006,2025년 찾아가는 교육 운영 계획,2025-09-02,3년,공개,,교육,전자
2025-기록-002,"2025년 기록물 평가, 폐기, 보존, 재분류",기록문화과,2025,0001,2025년 기록물 평가 계획,2025-02-05,30년,비공개,법령상 비공개,평가·계획,종이
2025-기록-002,"2025년 기록물 평가, 폐기, 보존, 재분류",기록문화과,2025,0002,2025년 기록물 폐기 목록,2025-04-16,30년,비공개,법령상 비공개,폐기·목록,전자
2025-기록-002,"2025년 기록물 평가, 폐기, 보존, 재분류",기록문화과,2025,0003,2025년 보존 재분류 결과,2025-07-24,10년 후,비공개,법령상 비공개,보존·재분류,종이
2025-기록-002,2025년 기록물 평가,기록문화과,2025,0004,2025년 평가 결과 보고,2025-09-30,30년,일부공개,개인정보,평가·결과,종이
2025-4-1,2025년 기록관리 위원회,기록문화과,2025,01,2025년 제1차 기록관리위원회 회의록,2025-01-30,준영구,공개,,,종이
2025-4-1,2025년 기록관리 위원회,기록문화과,2025,02,2025년 제2차 기록관리위원회 회의록,2025-05-30,준영구,공개,,위원회,종이
2025-4-1,2025년 기록관리 위원회,기록문화과,2025,03,2025년 제3차 기록관리위원회 회의록,2025-09-30,영구,공개,,위원회,종이`;

const CLEAN_KO = `철번호,철명,생산부서,생산연도,건번호,건명,생산일,보존기간,접근권한,비공개사유,색인어,매체
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0001,2025년 기록관리 기본교육 계획,2025-01-14,3년,공개,,교육·계획,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0002,2025년 기록관리 기본교육 결과 보고,2025-02-20,3년,공개,,교육·결과,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0003,2025년 기록관리 심화교육 계획,2025-05-12,3년,공개,,교육·계획,전자
2025-기록-001,2025년 기록관리 교육 운영,기록문화과,2025,0004,2025년 기록관리 심화교육 결과 보고,2025-09-11,3년,공개,,교육·결과,전자
2025-기록-002,2025년 기록물 이관,기록문화과,2025,0001,2025년 상반기 이관 계획,2025-01-20,5년,공개,,이관·계획,종이
2025-기록-002,2025년 기록물 이관,기록문화과,2025,0002,2025년 상반기 이관 목록,2025-03-14,5년,공개,,이관·목록,종이
2025-기록-002,2025년 기록물 이관,기록문화과,2025,0003,2025년 하반기 이관 계획,2025-07-02,5년,공개,,이관·계획,종이
2025-기록-002,2025년 기록물 이관,기록문화과,2025,0004,2025년 이관 결과 보고,2025-11-12,5년,공개,,이관·결과,종이
2025-기록-003,2025년 기록물 평가와 재분류,기록문화과,2025,0001,2025년 기록물 평가 계획,2025-02-05,30년,비공개,법령상 비공개,평가·계획,종이
2025-기록-003,2025년 기록물 평가와 재분류,기록문화과,2025,0002,2025년 기록물 폐기 목록,2025-04-16,30년,비공개,법령상 비공개,폐기·목록,종이
2025-기록-003,2025년 기록물 평가와 재분류,기록문화과,2025,0003,2025년 보존 재분류 결과,2025-06-24,30년,비공개,법령상 비공개,보존·재분류,종이
2025-기록-003,2025년 기록물 평가와 재분류,기록문화과,2025,0004,2025년 평가 결과 보고,2025-08-30,30년,비공개,법령상 비공개,평가·결과,종이`;

const BAD_EN = `File number,File title,Department,Year,Item number,Item title,Produced,Retention,Access,Reason,Index,Media
2025-REC-001,Records management training 2025,Records Division,2025,0001,Basic training plan 2025,2025-01-14,3 years,Open,,training·plan,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0002,Basic training plan (final),2025-03-04,3 years,Open,,training·plan,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0004,Advanced training report 2025,2025-06-18,5 years,Closed,,,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0005,Advanced training report 2025,2025-06-18,3 years,Open,,training·report,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0006,Outreach training plan 2025,2025-09-02,3 years,Open,,training,Electronic
2025-REC-002,"Appraisal, disposal, preservation, reclassification",Records Division,2025,0001,Appraisal plan 2025,2025-02-05,30 years,Closed,Closed by law,appraisal·plan,Paper
2025-REC-002,"Appraisal, disposal, preservation, reclassification",Records Division,2025,0002,Disposal list 2025,2025-04-16,30 years,Closed,Closed by law,disposal·list,Electronic
2025-REC-002,"Appraisal, disposal, preservation, reclassification",Records Division,2025,0003,Preservation reclassification result 2025,2025-07-24,in 10 years,Closed,Closed by law,preservation·reclassification,Paper
2025-REC-002,Appraisal 2025,Records Division,2025,0004,Appraisal report 2025,2025-09-30,30 years,Some open,Personal data,appraisal·report,Paper
2025-4-1,Records committee 2025,Records Division,2025,01,Committee minutes 1st meeting 2025,2025-01-30,Semi-permanent,Open,,,Paper
2025-4-1,Records committee 2025,Records Division,2025,02,Committee minutes 2nd meeting 2025,2025-05-30,Semi-permanent,Open,,committee,Paper
2025-4-1,Records committee 2025,Records Division,2025,03,Committee minutes 3rd meeting 2025,2025-09-30,Permanent,Open,,committee,Paper`;

const CLEAN_EN = `File number,File title,Department,Year,Item number,Item title,Produced,Retention,Access,Reason,Index,Media
2025-REC-001,Records management training 2025,Records Division,2025,0001,Basic training plan 2025,2025-01-14,3 years,Open,,training·plan,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0002,Basic training report 2025,2025-02-20,3 years,Open,,training·report,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0003,Advanced training plan 2025,2025-05-12,3 years,Open,,training·plan,Electronic
2025-REC-001,Records management training 2025,Records Division,2025,0004,Advanced training report 2025,2025-09-11,3 years,Open,,training·report,Electronic
2025-REC-002,Records transfer 2025,Records Division,2025,0001,First-half transfer plan 2025,2025-01-20,5 years,Open,,transfer·plan,Paper
2025-REC-002,Records transfer 2025,Records Division,2025,0002,First-half transfer list 2025,2025-03-14,5 years,Open,,transfer·list,Paper
2025-REC-002,Records transfer 2025,Records Division,2025,0003,Second-half transfer plan 2025,2025-07-02,5 years,Open,,transfer·plan,Paper
2025-REC-002,Records transfer 2025,Records Division,2025,0004,Transfer report 2025,2025-11-12,5 years,Open,,transfer·report,Paper
2025-REC-003,Appraisal and reclassification 2025,Records Division,2025,0001,Appraisal plan 2025,2025-02-05,30 years,Closed,Closed by law,appraisal·plan,Paper
2025-REC-003,Appraisal and reclassification 2025,Records Division,2025,0002,Disposal list 2025,2025-04-16,30 years,Closed,Closed by law,disposal·list,Paper
2025-REC-003,Appraisal and reclassification 2025,Records Division,2025,0003,Preservation reclassification result 2025,2025-06-24,30 years,Closed,Closed by law,preservation·reclassification,Paper
2025-REC-003,Appraisal and reclassification 2025,Records Division,2025,0004,Appraisal report 2025,2025-08-30,30 years,Closed,Closed by law,appraisal·report,Paper`;

export const SAMPLE_BAD_KO = BAD_KO;
export const SAMPLE_CLEAN_KO = CLEAN_KO;
export const SAMPLE_BAD_EN = BAD_EN;
export const SAMPLE_CLEAN_EN = CLEAN_EN;

export function sample(kind, lang = "ko") {
  const en = lang === "en";
  if (kind === "clean") return en ? CLEAN_EN : CLEAN_KO;
  return en ? BAD_EN : BAD_KO;
}
