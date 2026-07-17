import Link from "next/link";

const PERSONAS = [
  {
    id: "quick",
    name: "Quick study",
    blurb: "Picks things up fast, but tests your precision with sharp questions.",
  },
  {
    id: "average",
    name: "Steady learner",
    blurb: "Gets there with a few stumbles. Watch for classic mistakes.",
  },
  {
    id: "struggling",
    name: "Needs coaching",
    blurb: "Confused early and often. Your scaffolding does the heavy lifting.",
  },
] as const;

export default function Lobby() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-16">
      <div className="rise w-full max-w-2xl text-center">
        <h1 className="font-[family-name:var(--font-display)] text-7xl sm:text-8xl tracking-tight text-chalk">
          Chalk
        </h1>
        <p className="mt-5 text-lg text-chalk-dim max-w-md mx-auto">
          You only know it if you can teach it. Coach an AI student through a
          worksheet — and get scored on how well you taught.
        </p>

        <section className="mt-12 text-left">
          <h2 className="text-sm uppercase tracking-widest text-chalk-dim mb-3">
            Today&rsquo;s assessment
          </h2>
          <div className="border border-board-line rounded-lg p-5 bg-board-deep/60">
            <p className="font-[family-name:var(--font-display)] text-2xl text-chalk">
              The Power Rule
            </p>
            <p className="text-chalk-dim mt-1 text-sm">
              Calculus I · 4 problems · ~10 minutes
            </p>
          </div>
        </section>

        <section className="mt-8 text-left">
          <h2 className="text-sm uppercase tracking-widest text-chalk-dim mb-3">
            Pick your student
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {PERSONAS.map((p, i) => (
              <Link
                key={p.id}
                href={`/session?persona=${p.id}`}
                className="rise group border border-board-line rounded-lg p-4 bg-board-deep/40 hover:border-gold hover:bg-board-deep transition-colors"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <p className="font-medium text-chalk group-hover:text-gold transition-colors">
                  {p.name}
                </p>
                <p className="text-sm text-chalk-dim mt-1.5 leading-snug">
                  {p.blurb}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
