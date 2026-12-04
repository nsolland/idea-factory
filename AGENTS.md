# Agent instructions — idea-factory

Compare alternative business strategies before spending money. Requires Git and Node.js 20+; no account or API key.

## Install and verify

```sh
git clone https://github.com/rrglab/idea-factory.git
cd idea-factory
npm ci
npm test
npm run evaluate -- examples/service.json 100
```

The last command emits JSON with scenario scores, modeled win shares and unresolved hypotheses. To try your own idea, copy examples/service.json and edit the claims, assumptions, scenarios and weights. Results depend on inputs; they are not market validation.

## Execution rules

- Read README.md and the supplied example before changing inputs.
- Report the actual command, exit status, observed output and any skips or errors. Do not claim a result you have not observed.
- Use an isolated working directory; never expose credentials or private inputs. Ask before enabling external effects or paid services.

## Exploratory simulation

After `npm run build`, run `npm run --silent explore -- examples/resource-dynamics.json 200`
or substitute `examples/market-dynamics.json`. For a new problem, start from an
example: state the phenomenon, competing worlds, plausible missing mechanisms
with falsifiable hypotheses and next tests, policies, and possible shocks.
Do not label simulated discoveries as verified facts. Use both positive and
negative search where relevant; inspect both the random baseline and adaptive
search, then replay important candidates and remove individual mechanisms.
Revise assumptions and repeat only when the new model can distinguish a
meaningful hypothesis. Record the input, seed, budget and receipt. Use
`npm run --silent benchmark -- 30 200` for a reproducible two-domain comparison.

## Discover missing mechanisms

If measured transitions disagree with a world model, use
`npm run --silent discover -- observations.json` after building.
Generate a synthetic example with
`node scripts/generate-discovery-example.mjs > observations.json`.
Use independent training and holdout groups, accurate context and
unmodified observations. Never tune on the holdout. Treat an emitted
mechanism as an executable hypothesis; test competing explanations
with new interventions and assess multi-step behavior before accepting it.
The benchmark is `npm run --silent benchmark:discovery -- 30`.
