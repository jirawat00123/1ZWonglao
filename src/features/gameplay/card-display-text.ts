const PENALTY_LABEL_PREFIX = /^\s*(?:ผลเมื่อข้าม|ผลเมื่อปฏิเสธหรือทำไม่ได้)\s*[:：]\s*/u;

const SKIP_RESULT_TRAILER =
  /\s*(?:แต่\s*)?ต้อง\s*รับโทษ(?:ตามการ์ด|แทนภารกิจ)?[^.!?。]*[.!?。]*$|\s*(?:(?:แต่|และ|แล้ว|ส่วน)\s*)?(?:ให้)?(?:ดูผล|รับผล|ผล(?:จะ)?(?:แสดง|อยู่)?(?:ใน|ที่)?ช่องผล)[^.!?。]*[.!?。]*$/u;

/** Remove UI wording from source content so the label is rendered only once. */
export function getPenaltyDisplayText(value: string): string {
  return value.replace(PENALTY_LABEL_PREFIX, '').trim();
}

/** Keep the skip instruction focused on the action; the adjacent row shows its result. */
export function getSkipDisplayText(value: string): string {
  return value.replace(SKIP_RESULT_TRAILER, '').replace(/[,:;，、\s]+$/u, '').trim();
}
