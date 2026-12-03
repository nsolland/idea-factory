import assert from "node:assert/strict";
import test from "node:test";
import { renderComparisonReceipt, runParallelFutures } from "../src/parallel-futures/index.js";
import type { SimulationScenario } from "../src/parallel-futures/index.js";

function scenario(seed = 42): SimulationScenario {
  return {
    schemaVersion: "parallel-futures.v1",
    scenarioId: "deployment-choice",
    seed,
    assumptions: ["No simulated action is executed", "Input metrics are bounded comparison proxies"],
    initialState: { value: 10, risk: 10, readiness: 10 },
    scoreWeights: { value: 1, risk: -1, readiness: 0.5 },
    branches: [
      {
        branchId: "bounded",
        label: "Bounded rollout",
        speculative: false,
        assumptions: [],
        actions: [
          { actionId: "value", metric: "value", delta: 5, uncertainty: 2, reason: "Pilot value" },
          { actionId: "risk", metric: "risk", delta: -3, uncertainty: 1, reason: "Controls reduce risk" }
        ]
      },
      {
        branchId: "scale",
        label: "Immediate scale",
        speculative: true,
        assumptions: ["Demand remains stable"],
        actions: [
          { actionId: "value", metric: "value", delta: 12, uncertainty: 4, reason: "Scale value" },
          { actionId: "risk", metric: "risk", delta: 8, uncertainty: 3, reason: "Scale exposure" }
        ]
      }
    ]
  };
}

test("same scenario and seed produce the same receipt", () => {
  assert.deepEqual(runParallelFutures(scenario()), runParallelFutures(scenario()));
});

test("seed changes deterministic uncertainty and receipt hash", () => {
  const first = runParallelFutures(scenario(42));
  const second = runParallelFutures(scenario(43));
  assert.notEqual(first.receiptHash, second.receiptHash);
  assert.notDeepEqual(first.branches.map((branch) => branch.finalState), second.branches.map((branch) => branch.finalState));
});

test("parallel branches diverge", () => {
  const receipt = runParallelFutures(scenario());
  assert.notDeepEqual(receipt.branches[0].finalState, receipt.branches[1].finalState);
});

test("comparison ranks by score with deterministic tie-breaking", () => {
  const receipt = runParallelFutures(scenario());
  const sorted = [...receipt.comparison].sort((left, right) => left.rank - right.rank);
  assert.equal(sorted[0].rank, 1);
  assert.ok(sorted[0].score >= sorted[1].score);
});

test("speculative branches require explicit assumptions", () => {
  const invalid = scenario();
  const branches = invalid.branches.map((branch) =>
    branch.branchId === "scale" ? { ...branch, assumptions: [] } : branch
  );
  assert.throws(() => runParallelFutures({ ...invalid, branches }), /must state assumptions/i);
});

test("duplicate branch ids fail closed", () => {
  const invalid = scenario();
  assert.throws(
    () => runParallelFutures({ ...invalid, branches: [invalid.branches[0], invalid.branches[0]] }),
    /duplicate branchId/i
  );
});

test("simulation does not mutate input and freezes receipt objects", () => {
  const input = scenario();
  const before = JSON.stringify(input);
  const receipt = runParallelFutures(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal(Object.isFrozen(receipt), true);
  assert.equal(Object.isFrozen(receipt.branches), true);
  assert.equal(Object.isFrozen(receipt.branches[0].finalState), true);
  assert.equal(Object.isFrozen(receipt.branches[0].trace), true);
  assert.throws(() => {
    (receipt.branches[0].finalState as Record<string, number>).value = 999;
  }, TypeError);
});

test("markdown receipt exposes seed, assumptions and speculative status", () => {
  const markdown = renderComparisonReceipt(runParallelFutures(scenario()));
  assert.match(markdown, /Seed: 42/);
  assert.match(markdown, /No simulated action is executed/);
  assert.match(markdown, /## Comparison/);
  assert.match(markdown, /SPECULATIVE/);
});
