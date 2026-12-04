# Idea Factory

## Start here

Compare alternative business strategies before spending money. Requires Git and Node.js 20+; no account or API key.

```sh
git clone https://github.com/rrglab/idea-factory.git
cd idea-factory
npm ci
npm test
npm run evaluate -- examples/service.json 100
```

The last command emits JSON with scenario scores, modeled win shares and unresolved hypotheses. To try your own idea, copy examples/service.json and edit the claims, assumptions, scenarios and weights. Results depend on inputs; they are not market validation.

**Using an AI agent?** Give it the [agent instructions](AGENTS.md).

A small open-source tool for turning a business idea into explicit hypotheses, comparing alternative strategies through reproducible simulations, and identifying the next real-world experiments.

## Your own idea

Use your own JSON file with a title, hypotheses (claims, evidence references and next tests), explicit assumptions, numeric metrics, score weights, and at least two alternative scenarios. The tool returns repeated-seed score comparisons and unresolved hypotheses.

The example is synthetic. Scores and modeled win shares are conditional on your inputs: they are not market predictions or validation. Evidence labels are user-supplied and not independently verified. There are no network calls, agent deployments, external publication, or autonomous purchases.

## Origin

The deterministic Parallel Futures simulator is extracted from the MIT-licensed Idebank work by Njål Gaute Solland, with a standalone evaluation interface. This release contains no internal idea registry, research pipeline, credentials, or private project history.

A REHT Research Group open-source experiment. MIT license.

## Exploratory simulation

The original evaluator compares fixed branches. The exploratory engine instead
searches for unanticipated outcomes **within explicitly supplied dynamic models**.
It compares the same scenario across all policies, explores competing world
models and combinations of hypothesized mechanisms, and mutates event timing
and composition. No runtime dependency or model API is required.

```sh
npm run build
npm run --silent explore -- examples/resource-dynamics.json 200 > result.json
npm run --silent explore -- examples/market-dynamics.json 200
npm run --silent benchmark -- 30 200
```

An exploration input has:

- Initial numeric state, score weights, horizon, seed and objective
  (stress, opportunity, or both).
- Alternative worlds with explicit assumptions; each contains state-dependent
  rules. Optional mechanisms add rules, hypotheses and concrete next tests.
- Policies with conditional actions and shocks with assumptions and effects.
  Each rule reads the same post-shock state snapshot; effects are simultaneous.
  An effect adds a constant delta and optionally a scaled source metric.
  At most one shock occurs per step; all policies face the same candidate.
- Outcome descriptors and bin widths to preserve distinct types of outcome.

The receipt contains equal-budget random and adaptive searches; best adverse
and favorable outcomes relative to the nominal world, per-policy extrema,
distinct outcome cells (including world and policy identity), and a bounded
sample of cells with both score extrema. Repeated candidate evaluations count
towards the budget; unique candidate counts are reported separately.
One-factor ablations are reported for both extrema, with per-policy score
changes and evaluation overhead separate from search. No probabilities of
real-world outcomes are inferred.

Replay a candidate against the exact input:

```sh
node -e 'const fs=require("fs");fs.writeFileSync("candidate.json",JSON.stringify(JSON.parse(fs.readFileSync("result.json")).adaptive.best.candidate))'
npm run --silent explore -- examples/resource-dynamics.json replay candidate.json
```

The replay includes each step's state for every policy. The receipt binds to
the serialized problem by SHA-256. Keep the original problem JSON and check
the problem hash before interpreting a replay.

For open-ended discovery, an agent or human should propose competing causal
models and overlooked mechanisms, run the engine, inspect counterfactuals,
then revise the problem and specify real-world discriminating tests. The
engine combines and tests supplied hypotheses; it does not autonomously invent
unbounded new mechanisms, validate market demand, or select arbitrary external
solvers. No code or external effects can be injected through the input format.

The synthetic examples and [equal-budget benchmark results](benchmarks/exploration-v1.json) are reproducible; they are
not empirical validation of the models or proof that adaptive search always
wins. Inspired by the world/search separation and stress search in
[Fragility Discovery Engine](https://github.com/AgenticOp-io/fragility-discovery-engine),
exploratory modeling in [EMA Workbench](https://github.com/quaquel/EMAworkbench),
and quality-diversity methods in [pyribs](https://github.com/icaros-usc/pyribs).
This implementation is native TypeScript; no third-party implementation code
is incorporated.
