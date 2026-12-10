export function scheduleKey(courseId: string, lessonKey: string): string {
  return `${courseId}::${lessonKey}`;
}
