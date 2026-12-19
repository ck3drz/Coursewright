import { describe, expect, it } from 'vitest';
import type { StorageLike } from './store';
import {
  CHECKLIST_STEPS,
  ONBOARDING_STORAGE_KEY,
  beginOnboarding,
  checklistProgress,
  checklistSteps,
  chooseOnboardingPath,
  dismissOnboardingHint,
  emptyOnboarding,
  loadOnboarding,
  markOnboardingStep,
  restartOnboarding,
  saveOnboarding,
  skipOnboarding,
} from './onboarding';

function memoryStorage(initial?: string): StorageLike & { value: string | null } {
  const store = {
    value: initial ?? null,
    getItem: () => store.value,
    setItem: (_key: string, next: string) => {
      store.value = next;
    },
    removeItem: () => {
      store.value = null;
    },
  };
  return store;
}

describe('onboarding', () => {
  it('начинает с пустого состояния и не трогает библиотеку', () => {
    expect(ONBOARDING_STORAGE_KEY).toBe('pointer/onboarding/v1');
    expect(ONBOARDING_STORAGE_KEY).not.toBe('pointer/state/v1');
    const state = loadOnboarding(memoryStorage());
    expect(state.status).toBe('not_started');
    expect(state.path).toBeUndefined();
    expect(checklistProgress(state)).toEqual({ done: 0, total: 5 });
  });

  it('сохраняет выбранный путь и время начала', () => {
    const storage = memoryStorage();
    const next = chooseOnboardingPath(emptyOnboarding(), 'import');
    saveOnboarding(next, storage);
    const loaded = loadOnboarding(storage);

    expect(loaded.status).toBe('in_progress');
    expect(loaded.path).toBe('import');
    expect(loaded.steps['choose-path']).toBe(true);
    expect(loaded.startedAt).toBeTruthy();
  });

  it('отмечает шаги только во время обучения и не повторяет их', () => {
    const idle = markOnboardingStep(emptyOnboarding(), 'open-course');
    expect(idle.status).toBe('not_started');
    expect(idle.steps['open-course']).toBe(false);

    let state = chooseOnboardingPath(emptyOnboarding(), 'demo');
    state = markOnboardingStep(state, 'open-course');
    expect(state.steps['open-course']).toBe(true);
    expect(markOnboardingStep(state, 'open-course')).toBe(state);
  });

  it('завершает обучение после всех шагов чеклиста', () => {
    let state = chooseOnboardingPath(emptyOnboarding(), 'import');
    for (const step of CHECKLIST_STEPS) {
      expect(state.status).toBe('in_progress');
      state = markOnboardingStep(state, step);
    }
    expect(state.status).toBe('completed');
    expect(state.steps.completed).toBe(true);
    expect(state.completedAt).toBeTruthy();
    expect(checklistProgress(state)).toEqual({ done: 5, total: 5 });
  });

  it('в демо-сценарии четыре шага и нет шага синхронизации', () => {
    expect(checklistSteps('demo')).toEqual([
      'open-course',
      'open-first-lesson',
      'complete-lesson',
      'add-note',
    ]);
    expect(checklistSteps('ai')).toEqual([...CHECKLIST_STEPS]);
    expect(checklistSteps()).toEqual([...CHECKLIST_STEPS]);

    let state = chooseOnboardingPath(emptyOnboarding(), 'demo');
    expect(checklistProgress(state)).toEqual({ done: 0, total: 4 });
    for (const step of checklistSteps('demo')) {
      state = markOnboardingStep(state, step);
    }
    expect(state.status).toBe('completed');
    expect(checklistProgress(state)).toEqual({ done: 4, total: 4 });
  });

  it('перезапускает обучение из «Помощи» без выбора пути', () => {
    const state = beginOnboarding();
    expect(state.status).toBe('in_progress');
    expect(state.path).toBeUndefined();
    expect(checklistProgress(state)).toEqual({ done: 0, total: 5 });
  });

  it('пропускает обучение, сохраняя прогресс, и позволяет начать заново', () => {
    let state = chooseOnboardingPath(emptyOnboarding(), 'ai');
    state = markOnboardingStep(state, 'open-course');
    state = skipOnboarding(state);
    expect(state.status).toBe('skipped');
    expect(state.steps.skipped).toBe(true);
    expect(state.steps['open-course']).toBe(true);
    expect(markOnboardingStep(state, 'add-note').status).toBe('skipped');

    expect(restartOnboarding().status).toBe('not_started');
  });

  it('запоминает закрытые подсказки', () => {
    const state = dismissOnboardingHint(emptyOnboarding(), 'lessonHintDismissed');
    expect(state.lessonHintDismissed).toBe(true);
    expect(dismissOnboardingHint(state, 'lessonHintDismissed')).toBe(state);

    const note = dismissOnboardingHint(state, 'noteHintDismissed');
    expect(note.noteHintDismissed).toBe(true);
  });

  it('устойчиво читает битые и чужие данные', () => {
    expect(loadOnboarding(memoryStorage('{не json')).status).toBe('not_started');
    expect(loadOnboarding(memoryStorage(JSON.stringify({ status: 'unknown' }))).status).toBe(
      'not_started',
    );
    const partial = loadOnboarding(
      memoryStorage(
        JSON.stringify({
          status: 'in_progress',
          path: 'demo',
          steps: { 'open-course': true, 'add-note': 'да' },
        }),
      ),
    );
    expect(partial.path).toBe('demo');
    expect(partial.steps['open-course']).toBe(true);
    expect(partial.steps['add-note']).toBe(false);
  });
});
