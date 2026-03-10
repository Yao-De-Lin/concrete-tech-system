export interface SensitivityPoint {
  value: number;
  strength: number;
}

export interface OptimizationSuggestion {
  parameter: string;
  current: number;
  suggested: number;
  reason: string;
}

export interface ConcreteMix {
  id: string;
  cement: number;
  slag: number;
  ash: number;
  water: number;
  superplasticizer: number;
  coarseAggregate: number;
  fineAggregate: number;
  age: number;
  timestamp: number;
  predictedStrength?: number;
  analysis?: string;
  sensitivity?: {
    parameter: string;
    data: SensitivityPoint[];
  };
  optimizations?: OptimizationSuggestion[];
}

export type ViewType = 'dashboard' | 'predict' | 'analytics' | 'history';
