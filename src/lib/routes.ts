export function courseHref(courseId: string): string {
  return `#/course/${courseId}`;
}

export function lessonHref(courseId: string, moduleIndex: number, lessonIndex: number): string {
  return `#/course/${courseId}/lesson/${moduleIndex}/${lessonIndex}`;
}
