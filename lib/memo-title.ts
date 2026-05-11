import type { LaunchEntity, Memo } from "@/lib/types";

export function getMemoSection(memo: Memo, source?: LaunchEntity) {
  return source?.departmentName || source?.section || memo.sourceType || "Раздел запуска";
}

export function getMemoSubject(memo: Memo, source?: LaunchEntity) {
  const section = getMemoSection(memo, source);
  const prefix = `${memo.memoNumber} — ${section} — `;

  if (source?.title) {
    return source.title;
  }

  return memo.title.startsWith(prefix) ? memo.title.slice(prefix.length) : memo.title;
}

export function getMemoDisplayTitle(memo: Memo, source?: LaunchEntity) {
  return `${memo.memoNumber} — ${getMemoSection(memo, source)} — ${getMemoSubject(memo, source)}`;
}
