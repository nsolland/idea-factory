export type NumericState = Readonly<Record<string, number>>;

export type SimulationAction = Readonly<{
  actionId: string;
  metric: string;
  delta: number;
  uncertainty?: number;
  reason: string;
}>;

export type SimulationBranch = Readonly<{
  branchId: string;
  label: string;
  speculative: boolean;
  assumptions: readonly string[];
  actions: readonly SimulationAction[];
}>;

export type SimulationScenario = Readonly<{
  schemaVersion: "parallel-futures.v1";
  scenarioId: string;
  seed: number;
  assumptions: readonly string[];
  initialState: NumericState;
  scoreWeights: NumericState;
  branches: readonly SimulationBranch[];
}>;

export type TraceStep = Readonly<{
  actionId: string;
  metric: string;
  before: number;
  nominalDelta: number;
  uncertaintyDelta: number;
  after: number;
  reason: string;
}>;

export type BranchResult = Readonly<{
  branchId: string;
  label: string;
  speculative: boolean;
  assumptions: readonly string[];
  finalState: NumericState;
  score: number;
  trace: readonly TraceStep[];
}>;

export type ComparisonEntry = Readonly<{
  rank: number;
  branchId: string;
  score: number;
}>;

export type SimulationReceipt = Readonly<{
  schemaVersion: "parallel-futures-receipt.v1";
  runId: string;
  scenarioId: string;
  seed: number;
  assumptions: readonly string[];
  branches: readonly BranchResult[];
  comparison: readonly ComparisonEntry[];
  receiptHash: string;
}>;
