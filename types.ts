
export interface Feedback {
  clarity: string;
  accuracy: string;
  completeness: string;
  overall: string;
}

export enum InterviewState {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  PROCESSING = 'PROCESSING',
  FEEDBACK_READY = 'FEEDBACK_READY',
  FINISHED = 'FINISHED',
}
