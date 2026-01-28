export interface SubmitSessionEventRequest {
  eventType: string;
  name: string;
  duration: number;
  timestamp: string;
  extra?: string; // optional
}

export interface SubmitSessionRequest {
  sessionId: number;
  userId: string;
  startTime: string;
  endTime: string;
  totalDuration: number;
  events?: SubmitSessionEventRequest[]; // optional array
}
