// Decides whether a costs file can be trusted. Nothing from the file is shown
// as checked unless every one of these rules passes.
import {
  AllOf, Identity, OIDCBuildSignerDigest, OIDCIssuerV2, OIDCRunnerEnvironment,
  OIDCSourceRepositoryURI, GITHUB_OIDC_ISSUER, SigstoreVerifier,
} from '@freedomofpress/sigstore-browser';

export const REPO = 'wjleddy/site-costs-prototype';
// The one version of the tool this page accepts.
export const TOOL_VERSION = 'd1fbb5abbb308720a5e08074ea0230921142e862';
const TOOL = `https://github.com/${REPO}/.github/workflows/sign.yml@${TOOL_VERSION}`;

const rules = new AllOf([
  new OIDCIssuerV2(GITHUB_OIDC_ISSUER), // signed through GitHub
  new Identity({ identity: TOOL }), // by the tool's own workflow
  new OIDCBuildSignerDigest(TOOL_VERSION), // at exactly this version
  new OIDCRunnerEnvironment('github-hosted'), // on GitHub's machines, not the owner's
  new OIDCSourceRepositoryURI(`https://github.com/${REPO}`), // for this site's repository
]);

let ready;
/** Loads the public signing keys, which come with signatures of their own. */
export function loadKeys() {
  ready ??= (async () => {
    const verifier = new SigstoreVerifier();
    await verifier.loadSigstoreRootWithTUF();
    return verifier;
  })().catch((e) => {
    ready = undefined;
    throw e;
  });
  return ready;
}

/** Returns the file's contents if it passes every rule, and throws if not. */
export async function check(bytes, bundle) {
  const verifier = await loadKeys();
  if ((await verifier.verifyArtifactPolicy(rules, bundle, bytes)) !== true) {
    throw new Error('The signature did not pass');
  }
  const file = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (file.version !== 1) throw new Error('Unknown file version');
  return file;
}
