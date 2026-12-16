export type Session = { date: string; time?: string };

export const sessionNames = {
  FirstPractice: "Practice 1",
  SecondPractice: "Practice 2",
  ThirdPractice: "Practice 3",
  SprintShootout: "Sprint qualifying",
  SprintQualifying: "Sprint qualifying",
  Sprint: "Sprint",
  Qualifying: "Qualifying",
} as const;

export type Race = Session &
  Partial<Record<keyof typeof sessionNames, Session>> & {
    season: string;
    round: string;
    raceName: string;
    url?: string;
    Circuit: {
      circuitId?: string;
      circuitName: string;
      Location: { locality: string; country: string };
    };
  };

export type Standing = {
  id: string;
  name: string;
  team?: string;
  color: string;
  position: string;
  wins: string;
  points: string;
};

export type Standings = { season: string; round?: string; rows: Standing[] };

export type RaceResult = {
  id: string;
  name: string;
  team?: string;
  color: string;
  position: string;
  positionText: string;
  points: string;
  grid?: string;
  status?: string;
  time?: string;
};

export type Classification = {
  season: string;
  round: string;
  rows: RaceResult[];
};

export type PointsStanding = { id: string; name: string; points: number };
export type RoundPoints = { race: Race; standings: PointsStanding[] };
