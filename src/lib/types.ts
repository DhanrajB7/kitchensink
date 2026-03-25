export interface Point {
  x: number;
  y: number;
}

export interface PlayerToken {
  id: string;
  x: number;
  y: number;
  team: 'home' | 'away';
  label: string;
  path: Point[];
}

export interface BallPath {
  points: Point[];
}

export interface TacticBoard {
  id?: string;
  share_id?: string;
  name: string;
  players: PlayerToken[];
  ball: BallPath;
  created_at?: string;
}

export interface Formation {
  name: string;
  label: string;
  home: { label: string; x: number; y: number }[];
  away: { label: string; x: number; y: number }[];
}
