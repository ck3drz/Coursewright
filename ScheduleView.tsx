import type { Course, CourseProgress, Schedule } from '../types';
import { MonthCalendar } from '../components/MonthCalendar';
import { WeekActivity } from '../components/WeekActivity';

interface ScheduleViewProps {
  courses: Course[];
  progress: Record<string, CourseProgress>;
  schedule: Schedule;
  onMoveLesson: (courseId: string, lessonKey: string, iso: string) => void;
  onResetLesson: (courseId: string, lessonKey: string) => void;
}

export function ScheduleView({
  courses,
  progress,
  schedule,
  onMoveLesson,
  onResetLesson,
}: ScheduleViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <header>
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Расписание</h1>
        <p className="mt-2 text-sm text-muted">Активность за неделю и уроки по дням месяца.</p>
      </header>

      <div className="mt-8">
        <WeekActivity courses={courses} progress={progress} />
      </div>

      <div className="mt-8">
        <MonthCalendar
          courses={courses}
          progress={progress}
          schedule={schedule}
          onMoveLesson={onMoveLesson}
          onResetLesson={onResetLesson}
        />
      </div>
    </div>
  );
}
