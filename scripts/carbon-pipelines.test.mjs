// This repository's Carbon pipelines (zaru ITEM-1437; Carbon SCM
// specification chapter 12; Carbon Forge ADR-0216 D2 and ADR-0217 D2.2, D3.6
// and D4).
//
// .carbon/pipelines/carbon-scm-site-deploy.yaml is .github/workflows/deploy.yml
// translated onto AEGIS: one inline manifest that Carbon Forge dispatches on
// every cut, every 30 minutes on the newest cut, and by hand.
// .github/workflows/catalog-drift.yml is translated the same way into two
// (zaru ITEM-1545, ITEM-1683): .carbon/pipelines/carbon-scm-site-ci.yaml, the
// drift check's tests, on every landing and cut and by hand, and
// .carbon/pipelines/carbon-scm-site-drift.yaml, the check itself, which reads
// a secret, daily and by hand. These tests read each as Carbon Forge's pipeline reader reads its
// envelope, and hold them to the translation's rules:
//
// - every job of every GitHub workflow has a state of the pipeline its
//   workflow is translated into, or is named in ON_GITHUB with the reason it
//   has none, so a job added to a workflow without its translation or its
//   reason fails here;
// - every image is pulled from our registry, pinned by digest;
// - a scheduled run reads the newest cut, never the trunk (zaru ITEM-1437 Q1);
// - the secrets are named by vault path only, and each pipeline names only
//   the ones it reads.
//
// A pipeline's name is its tree's and its own, `<tree>-<name>`: Carbon Forge
// defines a pipeline name once in a workspace. A job's state is its id in
// capitals, `-` as `_`, under the job's name, or its id when it has none.
//
// Usage: npm test   (after npm install: it reads YAML with the yaml package)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');

const CI = 'carbon-scm-site-ci.yaml';
const DEPLOY = 'carbon-scm-site-deploy.yaml';
const DRIFT = 'carbon-scm-site-drift.yaml';
const PIPELINES = [CI, DEPLOY, DRIFT];

// The pipeline each GitHub workflow is translated into.
const PIPELINE_OF = { 'catalog-drift.yml': DRIFT, 'deploy.yml': DEPLOY };

// The GitHub jobs that stay on GitHub, each with its reason, keyed
// `<workflow file>/<job id>`.
const ON_GITHUB = {
  'verify-phenotype.yml/verify':
    "checks the SEAL trailers of the git phenotype's commit on GitHub's main; a Carbon run reads the record, not a git commit",
};

// The vault paths the deploy's secrets are read from (AEGIS ADR-164 V4).
const SECRETS = {
  CARBON_TOKEN: '((secret.carbon-scm-site/carbon#read_token))',
  CLOUDFLARE_API_TOKEN: '((secret.carbon-scm-site/cloudflare#api_token))',
};

// The drift check reads the record with the same read-only Carbon token,
// and nothing else.
const DRIFT_SECRETS = { CARBON_TOKEN: SECRETS.CARBON_TOKEN };

const pipeline = (file) => parse(read(`.carbon/pipelines/${file}`));
const states = (file) => pipeline(file).spec?.spec?.states ?? {};
const command = (state) => (state?.command ?? []).join('\n');
const stateOfJob = (job) => job.toUpperCase().replaceAll('-', '_');

test('the pipelines are carbon-scm-site-ci.yaml, -deploy.yaml and -drift.yaml, and nothing else', () => {
  assert.deepEqual(readdirSync(path.join(root, '.carbon/pipelines')).sort(), PIPELINES);
});

test('the deploy is the envelope Carbon Forge reads, named <tree>-<name>, around an inline Workflow', () => {
  const doc = pipeline(DEPLOY);
  assert.deepEqual(Object.keys(doc).sort(), ['concurrency', 'name', 'on', 'spec']);
  assert.equal(doc.name, 'carbon-scm-site-deploy');
  assert.equal(doc.spec.kind, 'Workflow');
  assert.equal(doc.spec.metadata?.name, 'carbon-scm-site-deploy');
  const all = states(DEPLOY);
  assert.ok(Object.keys(all).includes(doc.spec.spec?.initial_state));
  assert.deepEqual(doc.concurrency, { group: 'deploy-carbon-scm-com', cancel_in_progress: false });
});

test('the ci and the drift check are each the envelope Carbon Forge reads, named <tree>-<name>, around an inline Workflow', () => {
  for (const [file, name] of [[CI, 'carbon-scm-site-ci'], [DRIFT, 'carbon-scm-site-drift']]) {
    const doc = pipeline(file);
    assert.deepEqual(Object.keys(doc).sort(), ['concurrency', 'name', 'on', 'spec']);
    assert.equal(doc.name, name);
    assert.equal(doc.spec.kind, 'Workflow');
    assert.equal(doc.spec.metadata?.name, name);
    const all = states(file);
    assert.ok(Object.keys(all).includes(doc.spec.spec?.initial_state));
    assert.equal(doc.concurrency?.cancel_in_progress, false);
  }
});

test('every GitHub job has its state, under its own name, or a reason it stays on GitHub', () => {
  const dir = path.join(root, '.github/workflows');
  const missing = [];
  const jobs = [];
  for (const file of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort()) {
    const wf = parse(readFileSync(path.join(dir, file), 'utf8'));
    const all = PIPELINE_OF[file] ? states(PIPELINE_OF[file]) : {};
    for (const [id, job] of Object.entries(wf.jobs ?? {})) {
      const key = `${file}/${id}`;
      jobs.push(key);
      const state = all[stateOfJob(id)];
      if (state) {
        assert.equal(state.name, job.name ?? id, `${key}'s state carries the job's name`);
        assert.equal(ON_GITHUB[key], undefined, `${key} is translated: take it out of ON_GITHUB`);
      } else if (!ON_GITHUB[key]) {
        missing.push(key);
      }
    }
  }
  assert.deepEqual(missing, [], 'GitHub jobs with no state and no reason');
  for (const key of Object.keys(ON_GITHUB)) assert.ok(jobs.includes(key), `${key} is named, but no workflow has it`);
});

// GitHub deploys a push to main (a cut of this tree), every 30 minutes main
// (the last cut), and by hand. The schedule reads the newest cut, never the
// trunk, which may hold lanes landed but never cut (zaru ITEM-1437 Q1).
test('the deploy runs on every cut, every 30 minutes on the newest cut, and by hand', () => {
  const on = pipeline(DEPLOY).on;
  assert.deepEqual(Object.keys(on).sort(), ['cut.taken', 'manual', 'schedule']);
  assert.deepEqual(on['cut.taken'] ?? {}, {});
  assert.deepEqual(on.manual ?? {}, {});
  assert.deepEqual(on.schedule, { cron: '*/30 * * * *', at: 'latest_cut' });
});

test("the deploy runs deploy.yml's steps in its order, deploying a schedule only when the projection moved", () => {
  const state = states(DEPLOY).DEPLOY;
  const text = command(state);
  let at = -1;
  for (const step of [
    'npm install --no-audit --no-fund',
    'npm test',
    'npm run sync',
    'node scripts/projection-drift.mjs decide',
    "grep -qx 'deploy=true' \"$GITHUB_OUTPUT\"",
    'node scripts/projection-drift.mjs write',
    'npm run typecheck',
    'npm run deploy',
  ]) {
    const found = text.indexOf(step, at + 1);
    assert.ok(found > at, `DEPLOY runs ${step} after the step before it`);
    at = found;
  }
  assert.equal(state.env?.EVENT, '{{input.carbon_pipeline.event}}');
  assert.equal(state.env?.SITE_URL, 'https://carbon-scm.com');
  assert.equal(state.environment, 'production');
});

// The comparison with GitHub is made on cuts (Carbon Forge ADR-0229 D2): a
// cut starts the ci here and reaches GitHub as a push to main. Both sides run
// on every one, so neither has a paths filter: a commit with one side missing
// keeps the tree from cutting over (D3).
test('the ci runs on every landing, on every cut, and by hand', () => {
  const on = pipeline(CI).on;
  assert.deepEqual(Object.keys(on).sort(), ['cut.taken', 'lane.landed', 'manual']);
  for (const [event, filter] of Object.entries(on)) assert.deepEqual(filter ?? {}, {}, event);
});

test("GitHub's catalog-drift.yml runs on every push to main, a cut's, with no filter", () => {
  const on = parse(read('.github/workflows/catalog-drift.yml')).on;
  assert.deepEqual(on.push, { branches: ['main'] });
});

// The drift check reads the record, not this tree's cut, so its schedule
// reads the trunk, as GitHub's reads main.
test("the drift check runs on GitHub's schedule and by hand, and on no landing or cut", () => {
  const on = pipeline(DRIFT).on;
  assert.deepEqual(Object.keys(on).sort(), ['manual', 'schedule']);
  assert.deepEqual(on.manual ?? {}, {});
  assert.deepEqual(on.schedule, { cron: '47 6 * * *' });
});

// A shadow run reads no vault (Carbon Forge ADR-0229 D1.3), and AEGIS refuses
// a step that names a ((secret.…)) in such a run before its container starts,
// which fails the run. The comparison reads the run's conclusion, so a ci
// that named one would disagree with GitHub on every commit.
test("the ci tests the drift check, names no secret, and so can pass in a shadow run", () => {
  const all = states(CI);
  assert.deepEqual(Object.keys(all), ['DRIFT_TEST']);
  assert.ok(command(all.DRIFT_TEST).includes('node --test scripts/catalog-drift.test.mjs'));
  assert.doesNotMatch(JSON.stringify(pipeline(CI)), /\(\(secret\./);
});

test('the ci and the drift check deploy nothing and name no environment', () => {
  for (const file of [CI, DRIFT]) {
    for (const [name, state] of Object.entries(states(file))) {
      assert.equal(state.environment, undefined, `${file}: ${name}`);
    }
  }
});

test("the drift check checks the token, then compares the published catalog with the server's API", () => {
  const text = command(states(DRIFT).DRIFT);
  let at = -1;
  for (const step of ['[ -n "${CARBON_TOKEN:-}" ]', 'node scripts/catalog-drift.mjs']) {
    const found = text.indexOf(step, at + 1);
    assert.ok(found > at, `DRIFT runs ${step} after the step before it`);
    at = found;
  }
});

test('every image is pulled from our registry, pinned by digest', () => {
  for (const file of PIPELINES) {
    for (const [name, state] of Object.entries(states(file))) {
      if (state.image === undefined) continue;
      assert.match(state.image, /^ghcr\.io\/100monkeys-ai\/[^@\s]+@sha256:[0-9a-f]{64}$/, `${file}: ${name}`);
    }
  }
});

// Read from the whole parsed file: a comment that shows the form is no secret,
// and one named outside the states is still found.
test('the deploy names its secrets by vault path only', () => {
  const named = JSON.stringify(pipeline(DEPLOY)).match(/\(\(secret\.[^)]*\)\)/g) ?? [];
  assert.deepEqual(new Set(named), new Set(Object.values(SECRETS)));
  const env = states(DEPLOY).DEPLOY.env ?? {};
  for (const [name, ref] of Object.entries(SECRETS)) assert.equal(env[name], ref, `${name}`);
});

test('the drift check names only the Carbon read token, by vault path only', () => {
  const named = JSON.stringify(pipeline(DRIFT)).match(/\(\(secret\.[^)]*\)\)/g) ?? [];
  assert.deepEqual(new Set(named), new Set(Object.values(DRIFT_SECRETS)));
  const env = states(DRIFT).DRIFT.env ?? {};
  for (const [name, ref] of Object.entries(DRIFT_SECRETS)) assert.equal(env[name], ref, `${name}`);
});
