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
