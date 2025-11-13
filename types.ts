export interface GroundingSource {
  uri: string;
  title: string;
}

export interface Game {
  teams: string;
  dateTime: string;
}

export interface ChampionshipGroup {
  championship: string;
  games: Game[];
}

// New types for the structured analysis
export interface OddSuggestion {
  market: string;
  odd: string; // e.g., "~1.85"
  justification: string;
}

export interface ParlayBet {
  market: string;
  teams: string; // e.g., "Time A vs Time B"
}

export interface ParlaySuggestion {
  title: string;
  bets: ParlayBet[];
  combinedOdd: string; // e.g., "~3.50"
  justification: string;
}

export interface AnalysisResult {
  analysisText: string;
  bestOdds: OddSuggestion[];
  parlay: ParlaySuggestion;
  sources: GroundingSource[];
}
