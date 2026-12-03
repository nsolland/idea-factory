# Idea Factory

A small open-source tool for turning a business idea into explicit hypotheses, comparing alternative strategies through reproducible simulations, and identifying the next real-world experiments.

## Quick start

Requires Node.js 20+.

```sh
npm ci
npm test
npm run evaluate -- examples/service.json 100
```

Use your own JSON file with a title, hypotheses (claims, evidence references and next tests), explicit assumptions, numeric metrics, score weights, and at least two alternative scenarios. The tool returns repeated-seed score comparisons and unresolved hypotheses.

The example is synthetic. Scores and modeled win shares are conditional on your inputs: they are not market predictions or validation. Evidence labels are user-supplied and not independently verified. There are no network calls, agent deployments, external publication, or autonomous purchases.

## Origin

The deterministic Parallel Futures simulator is extracted from the MIT-licensed Idebank work by Njål Gaute Solland, with a standalone evaluation interface. This release contains no internal idea registry, research pipeline, credentials, or private project history.

A REHT Research Group open-source experiment. MIT license.
