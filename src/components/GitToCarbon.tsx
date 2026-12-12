const ROWS: { git: string; carbon: string; why: string }[] = [
  { git: 'git clone', carbon: '(nothing)', why: 'There is no local repository. Read with carbon tree get / grep, or carbon materialize only the files a build needs.' },
  { git: 'git checkout -b fix/x', carbon: 'carbon lane create fix/x', why: 'A lane is a set of patches over the live trunk. It copies nothing and never goes stale.' },
  { git: 'git add -A && git commit -m "…"', carbon: 'carbon patch --lane fix/x --intent "…"', why: 'One call, explicit operations, with the reason stored on the change.' },
  { git: 'git pull --rebase', carbon: '(nothing)', why: 'Every read of a lane is composed with the trunk as it is now.' },
  { git: 'git merge / gh pr merge', carbon: 'carbon lane land fix/x', why: 'Replays the lane onto the trunk as one atomic changeset, across every repository it touches, or refuses whole.' },
  { git: 'git tag v1.2.0', carbon: 'carbon cut v1.2.0', why: 'A sealed, signed snapshot of the whole workspace. It never moves.' },
  { git: 'git push', carbon: 'carbon archive publish --cut v1.2.0 --wait', why: 'Renders the cut as git commits, pushes them and follows the CI they start.' },
  { git: 'git log / git blame', carbon: 'carbon call trees.blame …', why: 'Answered on the server, with each change’s intent and actor. No clone needed.' },
  { git: 'git push --force', carbon: '(impossible)', why: 'History is forward-only and hash-chained. A revert is a new landing.' },
];

export function GitToCarbon() {
  return (
    <section aria-label="From git to carbon" className="space-y-5">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">If you know git</p>
        <h2 className="text-3xl font-bold tracking-tight text-white">You already know most of carbon.</h2>
        <p className="max-w-3xl text-zinc-300">
          The commands map one to one, except the ones that disappear.
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900/80 font-mono text-xs text-zinc-400">
            <tr>
              <th className="px-4 py-2.5 font-medium">git</th>
              <th className="px-4 py-2.5 font-medium text-emerald-300">carbon</th>
              <th className="hidden px-4 py-2.5 font-medium md:table-cell">what changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {ROWS.map((r) => (
              <tr key={r.git} className="align-top hover:bg-zinc-900/40">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-300">{r.git}</td>
                <td className={`px-4 py-3 font-mono text-xs ${r.carbon.startsWith('(') ? 'italic text-zinc-400' : 'text-emerald-300'}`}>
                  {r.carbon}
                  <span className="mt-1 block font-sans text-xs not-italic text-zinc-400 md:hidden">{r.why}</span>
                </td>
                <td className="hidden px-4 py-3 text-zinc-400 md:table-cell">{r.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-zinc-400">
        Every command, with every flag: the <a href="/docs/cli/reference" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">CLI reference</a>.
      </p>
    </section>
  );
}
