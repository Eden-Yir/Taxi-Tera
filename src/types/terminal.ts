export type CorridorDirection = 'Central' | 'East' | 'North' | 'South' | 'West';

export type VerificationFilter = 'all' | 'osm_verified' | 'field_pending';

export interface Terminal {
  id: string;
  name: string;
  amharicName?: string;
  aliases: string[];
  subcity: string;
  locality: string;
  corridor: CorridorDirection;
  lat: number;
  lng: number;
  coordinateSource: string;
  coordinateVerified: boolean;
  fieldSurveyStatus: 'pending_field_survey';
  nearbyTerminalIds: string[];
  documentedNotes: string;
  streetAddress: string | null;
  operatingHours: string | null;
  fareNote: string | null;
  verificationNote: string;
}

export interface PlaceOrigin {
  id: string;
  label: string;
  sublabel: string;
  lat: number;
  lng: number;
}

export interface RouteResponse {
  isVerifiedRoadRoute: boolean;
  provider: 'openrouteservice' | 'osrm' | 'straight_line_only';
  distanceKm: number;
  durationMin: number | null;
  coordinates: Array<[number, number]>;
  warning?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  subcityFilter: string;
  corridorFilter: string;
  resultCount: number;
  selectedTerminalId?: string;
  selectedTerminalName?: string;
  timestamp: string;
}
