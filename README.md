# Site costs prototype

A test of one idea: can a website show what it costs to run in a way that visitors can check, without trusting the site's owner?

**[Open the check page](https://wjleddy.github.io/site-costs-prototype/)**

It covers one real figure, the yearly price of a domain name. `porkbun.com` is only a stand-in for a site. This project has nothing to do with Porkbun.

## How it works

1. **[costs.yml](.github/workflows/costs.yml)** is the site owner's part. It names the domain and calls the tool at an exact version.
2. **[sign.yml](.github/workflows/sign.yml)** is the tool. It looks up the domain's registrar in the public registry record, reads that registrar's public renewal price, and has GitHub sign the result.
3. **[data/](data)** holds the signed file and its signature.
4. **[The check page](src/verify.js)** verifies the signature in the visitor's browser. It accepts a file only if this exact version of the tool made it, on GitHub's own machines, for this repository.

**[forge.yml](.github/workflows/forge.yml)** is a test. It has GitHub sign an invented figure without using the tool, and the page has to reject it.

## Check it without the page

```bash
gh attestation verify data/costs.json \
  --repo wjleddy/site-costs-prototype \
  --signer-workflow wjleddy/site-costs-prototype/.github/workflows/sign.yml \
  --signer-digest d1fbb5abbb308720a5e08074ea0230921142e862 \
  --deny-self-hosted-runners
```

## What it doesn't do

- It doesn't read private bills or tips.
- It doesn't run on a schedule. Each update is started by hand.
- The tool and the site share one repository here. In real use they'd be separate, with different owners.
- An owner could put back an older signed file. The page shows the date it was signed, but doesn't warn about its age.
- The browser check relies on [sigstore-browser](https://github.com/freedomofpress/sigstore-browser), which hasn't had a security audit.

## Rebuild the page

```bash
npm ci
npm run build
```
