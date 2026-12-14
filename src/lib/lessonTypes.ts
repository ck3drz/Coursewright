import type { LessonType } from '../types';

export const LESSON_TYPES: readonly LessonType[] = [
  'reading',
  'video',
  'exercise',
  'quiz',
  'project',
  'resource',
];

export const TYPE_LABEL: Record<LessonType, string> = {
  reading: 'Чтение',
  video: 'Видео',
  exercise: 'Практика',
  quiz: 'Квиз',
  project: 'Проект',
  resource: 'Материал',
};

export const TYPE_HINT: Record<LessonType, string> = {
  reading: 'Объяснение, примеры, разбор темы',
  video: 'Видео или лекция с таймкодами',
  exercise: 'Задача с критериями готовности',
  quiz: 'Проверка знаний с вопросами',
  project: 'Самостоятельная работа целиком',
  resource: 'Подборка ссылок и материалов',
};

export const TYPE_STYLE: Record<LessonType, string> = {
  reading: 'bg-[#eaf0e4] text-[#3d5a3b]',
  video: 'bg-[#e6eef4] text-[#35566b]',
  exercise: 'bg-[#f6ecd9] text-[#7a5a22]',
  quiz: 'bg-[#ece8f4] text-[#564274]',
  project: 'bg-[#f7e7df] text-[#8a4a31]',
  resource: 'bg-[#eceee8] text-[#4d5548]',
};

export const TYPE_TINT: Record<LessonType, string> = {
  reading: 'bg-tint-reading',
  video: 'bg-tint-video',
  exercise: 'bg-tint-exercise',
  quiz: 'bg-tint-quiz',
  project: 'bg-tint-project',
  resource: 'bg-tint-resource',
};
