export type FloorId = '3rd' | '4th';

export type BreakType = 'short' | 'lunch';

export type BreakStatus = 'Active' | 'Completed';

export type BreakEndReason = 'Early Return' | 'Timer Completed' | 'Admin Override';

export interface SME {
  id: string;
  name: string;
  createdAt: number;
}

export interface BreakRecord {
  id: string;
  smeId: string;
  smeName: string;
  breakType: BreakType;
  floor: FloorId;
  durationMinutes: number;
  startedAt: number;
  endsAt: number;
  endedAt: number | null;
  status: BreakStatus;
  endReason?: BreakEndReason | null;
}

export interface DashboardState {
  smes: SME[];
  breaks: BreakRecord[];
  operationalDay: string;
  lastResetAt: number;
  officeTimezone: string;
  serverTime: number;
  floorCapacityLimit: number;
}

export interface ToastMessage {
  id: string;
  variant: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}
