import type { Course, CourseProgress } from '../types';
import { createDemoCourse, DEMO_COURSE_ID } from '../data/demo';
import { emptyProgress, loadState, saveState, type StorageLike } from './store';

/** Демо живёт отдельно от настоящей библиотеки и никогда не попадает в облако. */
export const DEMO_STORAGE_KEY = 'pointer/demo/v1';

export interface DemoState {
  course: Course;
  progress: CourseProgress;
}

export function emptyDemoState(): DemoState {
  return { course: createDemoCourse(), progress: emptyProgress() };
}

export function loadDemoState(storage?: StorageLike): DemoState | null {
  const state = loadState(storage, DEMO_STORAGE_KEY);
  const course = state.courses.find((item) => item.id === DEMO_COURSE_ID);
  if (!course) return null;
  return {
    course: { ...course, source: 'demo' },
    progress: state.progress[course.id] ?? emptyProgress(),
  };
}

export function saveDemoState(demo: DemoState, storage?: StorageLike): void {
  saveState(
    {
      courses: [demo.course],
      progress: { [demo.course.id]: demo.progress },
      schedule: {},
    },
    storage,
    DEMO_STORAGE_KEY,
  );
}
