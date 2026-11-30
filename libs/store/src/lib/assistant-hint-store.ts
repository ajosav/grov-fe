import {createStore} from './create-store';

/** Per browser: once dismissed, the assistant's support hint stays hidden. */
interface AssistantHintState {
  supportHintDismissed: boolean;
  dismissSupportHint: () => void;
  reset: () => void;
}

export const useAssistantHintStore = createStore<AssistantHintState>(
  set => ({
    supportHintDismissed: false,
    dismissSupportHint: () => set({supportHintDismissed: true}),
    reset: () => set({supportHintDismissed: false}),
  }),
  {
    persist: {
      storage: 'local',
      key: 'assistant-hint',
      partialize: ({supportHintDismissed}) => ({supportHintDismissed}),
    },
  }
);
