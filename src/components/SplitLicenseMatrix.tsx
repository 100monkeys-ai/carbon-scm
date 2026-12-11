import { SPLIT_LICENSING_TIERS, ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export function SplitLicenseMatrix() {
  return (
    <section aria-label="Carbon SCM Split-Licensing Architecture" className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">
          Split Licensing: Open Source Forever, Zero Copyleft Friction for Clients
        </h2>
        <p className="text-sm opacity-85">
          Open source forever. Built to outlive any vendor—including us.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SPLIT_LICENSING_TIERS.map((tier) => (
          <div key={tier.id} className="rounded-xl border p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase opacity-70">{tier.layer}</div>
              <h3 className="text-lg font-semibold">{tier.license}</h3>
              <p className="text-xs font-mono opacity-80">{tier.components}</p>
              <p className="text-sm leading-relaxed">{tier.summary}</p>
              <ul className="text-xs space-y-1 pt-2 list-disc pl-4">
                {tier.guarantees.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t text-xs">
              <a href="/licensing" className="underline font-medium">
                Read licensing details &amp; FAQ →
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
        <span>
          Prefer managed multi-tenant workspaces, derived static docs, and spec-to-AST drift gates?
        </span>
        <a href={ECOSYSTEM_LINKS.carbonForgeCloud} className="underline font-semibold">
          Explore Carbon Forge Cloud (carbonforge.dev) →
        </a>
      </div>
    </section>
  );
}
