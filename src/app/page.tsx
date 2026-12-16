
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  ChartNoAxesCombined,
  CircleDollarSign,
  Database,
  Gauge,
  Layers3,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: ChartNoAxesCombined,
    title: "Understand your AI spending",
    description:
      "See how much each model and workload costs, with a clear breakdown of your monthly usage.",
  },
  {
    icon: Brain,
    title: "Find smarter alternatives",
    description:
      "Compare models by price and quality to find more affordable options for your workloads.",
  },
  {
    icon: Gauge,
    title: "Optimize automatically",
    description:
      "Discover savings opportunities through caching, batch processing, and intelligent routing.",
  },
  {
    icon: ShieldCheck,
    title: "Make informed decisions",
    description:
      "Get transparent calculations and understand exactly where your potential savings come from.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-zinc-950 transition-colors duration-200 dark:bg-[#09090b] dark:text-white">
      {/* Navigation */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400 text-black">
            <Layers3 size={21} />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Token<span className="text-emerald-500 dark:text-emerald-400">Tally</span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 text-sm text-zinc-500 dark:text-zinc-400 md:flex">
          <a href="#features" className="transition hover:text-zinc-950 dark:hover:text-white">
            Features
          </a>
          <a href="#how-it-works" className="transition hover:text-zinc-950 dark:hover:text-white">
            How it works
          </a>
        </div>

        <Link
          href="/analyze"
          className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-300"
        >
          Analyze costs <ArrowUpRight size={16} />
        </Link>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto max-w-7xl px-6 pb-24 pt-24 text-center md:pt-32">
        <div className="absolute left-1/2 top-10 -z-0 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />

        <div className="relative">
          <div className="mx-auto mb-8 flex w-fit items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-400/5 px-4 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-300">
            <Sparkles size={14} />
            AI cost intelligence for modern teams
          </div>

          <h1 className="mx-auto max-w-4xl text-5xl font-bold leading-tight tracking-tight md:text-7xl">
            Your AI costs are growing.
            <span className="block text-emerald-500 dark:text-emerald-400">
              They don't have to.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-zinc-600 dark:text-zinc-400 md:text-lg">
            Understand your LLM spending, discover cheaper model alternatives,
            and uncover optimization opportunities — all in one place.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/analyze"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-7 py-4 font-semibold text-black transition hover:-translate-y-1 hover:bg-emerald-300 sm:w-auto"
            >
              Analyze my AI costs <ArrowRight size={18} />
            </Link>

            <a
              href="#features"
              className="rounded-full border border-zinc-300 px-7 py-4 text-sm font-medium text-zinc-700 transition hover:border-zinc-500 hover:text-zinc-950 dark:border-white/10 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
            >
              Explore features
            </a>
          </div>

          <p className="mt-5 text-xs text-zinc-500 dark:text-zinc-500">
            No credit card required · Transparent cost calculations
          </p>
        </div>
      </section>

      {/* Dashboard preview */}
      <section className="mx-auto max-w-5xl px-6 pb-28">
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 shadow-2xl shadow-emerald-950/5 dark:border-white/10 dark:bg-[#111114] dark:shadow-emerald-950/20 md:p-8">
          <div className="mb-7 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Cost overview</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
                Example dashboard preview
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-600 dark:text-emerald-300">
              Preview
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-white/5 dark:bg-[#18181b]">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Current monthly spend
              </p>
              <p className="mt-3 text-3xl font-bold">$2,450</p>
              <p className="mt-2 text-xs text-zinc-500">
                Illustrative example
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-white/5 dark:bg-[#18181b]">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Optimized monthly spend
              </p>
              <p className="mt-3 text-3xl font-bold">$1,620</p>
              <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                Illustrative example
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-400/5 p-5">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Potential monthly savings
              </p>
              <p className="mt-3 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                $830
              </p>
              <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                33.9% potential reduction
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-zinc-200 bg-white p-5 dark:border-white/5 dark:bg-[#18181b]">
            <div className="mb-5 flex items-center gap-2">
              <CircleDollarSign size={18} className="text-emerald-500 dark:text-emerald-400" />
              <p className="text-sm font-semibold">Where savings come from</p>
            </div>

            {[
              ["Model optimization", "45%"],
              ["Prompt caching", "30%"],
              ["Batch processing", "25%"],
            ].map(([name, value]) => (
              <div key={name} className="mb-4 last:mb-0">
                <div className="mb-2 flex justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">{name}</span>
                  <span className="text-zinc-900 dark:text-white">{value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: value }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-zinc-200 bg-zinc-50 py-24 dark:border-white/5 dark:bg-[#0d0d10]"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              What TokenTally does
            </p>
            <h2 className="mt-4 text-3xl font-bold md:text-5xl">
              Spend smarter. Build better.
            </h2>
            <p className="mt-5 leading-7 text-zinc-600 dark:text-zinc-400">
              Get a clearer picture of your AI infrastructure costs and make
              optimization decisions with confidence.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-zinc-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-400/50 dark:border-white/10 dark:bg-[#141417] dark:hover:border-emerald-400/30"
                >
                  <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-600 dark:text-emerald-400">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-24 dark:bg-[#09090b]" id="how-it-works">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Simple process
          </p>
          <h2 className="mt-4 text-3xl font-bold md:text-5xl">
            From usage to savings in three steps.
          </h2>

          <div className="mt-14 grid gap-8 text-left md:grid-cols-3">
            {[
              ["01", "Describe your workload", "Enter your AI providers, models, and usage patterns."],
              ["02", "Analyze your spending", "TokenTally evaluates pricing and optimization opportunities."],
              ["03", "Discover your savings", "Compare your current spending with potential optimized costs."],
            ].map(([number, title, description]) => (
              <div
                key={number}
                className="border-t border-zinc-200 pt-6 dark:border-white/10"
              >
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {number}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-600 dark:text-zinc-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-white px-6 pb-24 dark:bg-[#09090b]">
        <div className="mx-auto max-w-5xl rounded-3xl border border-emerald-500/20 bg-emerald-400/5 px-6 py-16 text-center md:px-16">
          <Database className="mx-auto text-emerald-600 dark:text-emerald-400" size={32} />
          <h2 className="mt-6 text-3xl font-bold md:text-5xl">
            Take control of your AI costs.
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-zinc-600 dark:text-zinc-400">
            Start with your existing workloads and find out where your AI
            infrastructure could become more efficient.
          </p>
          <Link
            href="/analyze"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-7 py-4 font-semibold text-black transition hover:bg-emerald-300"
          >
            Start optimizing <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8 dark:border-white/5 dark:bg-[#09090b]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-sm text-zinc-500 md:flex-row">
          <p>© 2026 TokenTally. Built for smarter AI spending.</p>
          <p>Know what your AI costs. Discover what you could save.</p>
        </div>
      </footer>
    </main>
  );
}
