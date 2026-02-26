export interface LatLng {
  lat: number;
  lng: number;
}

export type EntityType = 'police' | 'suspect';
export type RiskLevel = 'High Risk' | 'Medium' | 'Low Risk';
export type SuspectStatus =
  | 'UNDER SURVEILLANCE'
  | 'PERSON OF INTEREST'
  | 'CLEARED'
  | 'COOPERATING';

export interface ActivityLog {
  id?: string;
  timestamp: Date;
  message: string;
  type:
    | 'SURVEILLANCE'
    | 'WARRANT'
    | 'INVESTIGATION'
    | 'EVIDENCE'
    | 'INTERVIEW'
    | 'FORENSICS'
    | 'RESPONSE'
    | 'DISPATCH'
    | 'BACKGROUND'
    | 'OBSERVATION';
  officer: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  location?: string;
}

export interface Note {
  id?: string;
  type:
    | 'BACKGROUND'
    | 'SURVEILLANCE'
    | 'INTERVIEW'
    | 'EVIDENCE'
    | 'OBSERVATION';
  content: string;
  author: string;
  timestamp: Date;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface Communication {
  id: string;
  type: string;
  durationMinutes?: number;
  parties: string[];
  summary: string;
  timestamp: Date;
  linkedSuspects: string[];
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'CRITICAL';
}

export interface Evidence {
  id: string;
  title: string;
  description: string;
  location: string;
  collectedBy: string;
  timestamp: Date;
  linkedSuspects: string[];
  status:
    | 'ANALYZING'
    | 'PROCESSED'
    | 'OBTAINED'
    | 'REVIEWED'
    | 'ANALYZED'
    | 'RECOVERED'
    | 'PROCESSING'
    | 'VERIFIED'
    | 'COLLECTED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'CRITICAL';
}

export interface TrackedEntity {
  id: string;
  name: string;
  type: EntityType;
  isCriminal: boolean;

  // New Dashboard fields
  age?: number;
  profession?: string;
  riskLevel?: RiskLevel;
  status?: SuspectStatus;
  address?: string;
  alibiStatement?: string;
  hidePath?: boolean;

  notes?: Note[];
  communications?: Communication[];
  evidence?: Evidence[];

  position: LatLng;
  path: LatLng[];
  speed: number; // km/h simulated
  direction: number; // degrees
  activityLogs: ActivityLog[];
  timelineEvents?: ActivityLog[];
  identified: boolean; // flagged by detection logic
  suspicionScore: number;
  historicalPath?: LatLng[][];
}
