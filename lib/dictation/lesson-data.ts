import { prisma } from "@/lib/db/prisma";
import { ensureMinBlanks } from "@/lib/generateBlanks";
import { parseWordTimings } from "@/lib/shadow/timing";
import { parseStressOverride } from "@/lib/shadow/prosody";
import type { VocabItem } from "@/components/practice/TranscriptVocabModal";

/** Bài chép chính tả kèm câu + chỗ trống, dùng chung cho /practice và bài mẫu công khai. */
export async function findDictationLesson(lessonId: string) {
  return prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      sentences: {
        orderBy: { orderIndex: "asc" },
        include: { blanks: { orderBy: { position: "asc" } } },
      },
      blanks: false,
      part: {
        select: {
          partNumber: true,
          testSet: { select: { name: true } },
        },
      },
    },
  });
}

type DictationLesson = NonNullable<Awaited<ReturnType<typeof findDictationLesson>>>;

/** Dữ liệu `lesson` cho PracticeClient. */
export function toPracticeLessonData(lesson: DictationLesson, partNumber: number) {
  let sentences = lesson.sentences.map((s) => ({
    id: s.id,
    orderIndex: s.orderIndex,
    content: s.content,
    startTime: s.startTime,
    endTime: s.endTime,
    speaker: s.speaker,
    optionLabel: s.optionLabel ?? null,
    wordTimings: parseWordTimings(s.wordTimings),
    stressOverride: parseStressOverride(s.stressOverride),
    isStarred: s.isStarred ?? null,
    blanks: s.blanks.map((b) => ({
      id: b.id,
      position: b.position,
      answer: b.answer,
      hint: b.hint,
    })),
  }));

  // Level 1 Part 2: ensure every sentence (Q + A + B + C) has ≥2 blanks
  if (partNumber === 2) {
    sentences = ensureMinBlanks(sentences, 2);
  }

  return {
    id: lesson.id,
    title: lesson.title,
    questionStart: lesson.questionStart,
    questionEnd: lesson.questionEnd,
    transcriptFull: lesson.transcriptFull,
    audioUrl: lesson.audioUrl,
    audioDuration: lesson.audioDuration,
    partNumber,
    correctOption: lesson.correctOption ?? null,
    explanation: lesson.explanation ?? null,
    sentences,
  };
}

export function lessonKeyVocab(lesson: DictationLesson): VocabItem[] | null {
  return Array.isArray(lesson.keyVocabulary) ? (lesson.keyVocabulary as unknown as VocabItem[]) : null;
}
