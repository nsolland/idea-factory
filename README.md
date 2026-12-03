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
