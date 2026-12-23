
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Check,
  FileSearch,
  FileText,
  Layers3,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: MessageSquareText,
    title: "Ask questions naturally",
    description:
      "Ask questions in plain language and get answers based on the content of your own documents.",
    color: "violet",
  },
  {
    icon: FileSearch,
    title: "Trace every answer",
    description:
      "Explore page-level citations and return to the original passage whenever you need to verify a claim.",
    color: "blue",
  },
  {
    icon: Layers3,
    title: "Understand complex PDFs",
    description:
      "Explore lengthy research papers, reports, and technical documents without searching page by page.",
    color: "amber",
  },
  {
    icon: BrainCircuit,
    title: "Context-aware retrieval",
    description:
      "Relevant passages are retrieved to give the AI the context needed to answer your question.",
    color: "emerald",
  },
  {
    icon: ShieldCheck,
    title: "Evidence-focused answers",
    description:
      "See the supporting text alongside an answer instead of relying on unsupported AI-generated claims.",
    color: "rose",
  },
  {
    icon: FileText,
    title: "One research workspace",
    description:
      "Keep your documents together and return to your research from one organized workspace.",
    color: "indigo",
  },
];

const workflow = [
  {
    number: "01",
    icon: Upload,
    title: "Upload",
    description: "Add your PDF to your document library.",
  },
  {
    number: "02",
    icon: FileSearch,
    title: "Retrieve",
    description: "Find the passages relevant to your question.",
  },
  {
    number: "03",
    icon: Sparkles,
    title: "Understand",
    description: "Explore answers with traceable evidence.",
  },
];

const colorStyles = {
  violet: "bg-violet-50 text-violet-700",
  blue: "bg-blue-50 text-blue-700",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
  rose: "bg-rose-50 text-rose-700",
  indigo: "bg-indigo-50 text-indigo-700",
};

function Brand() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-600/20">
        <BrainCircuit size={22} strokeWidth={2.2} />
      </span>
      <span className="text-xl font-extrabold tracking-tight text-slate-950">
        Docu<span className="text-violet-600">Mind</span>
      </span>
    </Link>
  );
}

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <div className="absolute -inset-5 rounded-[2.5rem] bg-violet-300/30 blur-3xl" />

      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
        <div className="flex h-14 items-center justify-between border-b border-slate-100 px-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white">
              <BrainCircuit size={17} />
            </span>
            <span className="text-sm font-bold text-slate-900">DocuMind</span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 sm:text-xs">
            Research workspace
          </span>
        </div>

        <div className="grid md:grid-cols-[0.82fr_1.18fr]">
          <div className="border-b border-slate-100 bg-slate-50 p-4 md:border-b-0 md:border-r sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Document
              </span>
              <FileText size={15} className="text-violet-600" />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <FileText size={18} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-800">
                    research-paper.pdf
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    PDF · 18 pages
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-3">
                <div className="h-1.5 rounded-full bg-slate-200" />
                <div className="h-1.5 w-[90%] rounded-full bg-slate-200" />
                <div className="h-1.5 w-[96%] rounded-full bg-slate-200" />
                <div className="h-1.5 w-[72%] rounded-full bg-slate-200" />
                <div className="rounded-md border-l-2 border-violet-500 bg-violet-50 p-2.5">
                  <div className="h-1.5 rounded-full bg-violet-200" />
                  <div className="mt-2 h-1.5 w-4/5 rounded-full bg-violet-200" />
                </div>
                <div className="h-1.5 w-[85%] rounded-full bg-slate-200" />
                <div className="h-1.5 w-[65%] rounded-full bg-slate-200" />
              </div>
              <p className="mt-3 text-center text-[10px] text-slate-400">
                Page 4 of 18
              </p>
            </div>

            <div className="mt-4 flex items-center gap-2 text-[10px] font-medium text-slate-500">
              <ShieldCheck size={14} className="text-emerald-600" />
              Source-linked document
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={15} className="text-violet-600" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Ask your document
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
              <p className="text-xs leading-5 text-slate-700">
                What are the main findings of this research?
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <BrainCircuit size={16} className="text-violet-600" />
              <span className="text-xs font-bold text-slate-900">
                AI response
              </span>
              <span className="ml-auto rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
                Evidence-based
              </span>
            </div>

            <p className="mt-3 text-xs leading-6 text-slate-600">
              The research highlights three key findings. The results indicate
              an improvement in the proposed approach, supported by the
              experimental evidence discussed in the paper.
            </p>

            <div className="mt-4 rounded-lg border border-violet-100 bg-violet-50/70 p-3">
              <div className="flex items-center gap-2 text-[10px] font-bold text-violet-700">
                <FileSearch size={13} />
                Supporting source · Page 4
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-600">
                The original document contains the passage supporting this
                part of the answer.
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
              <span className="text-[10px] text-slate-400">
                Ask a follow-up...
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 text-white">
                <ArrowRight size={12} />
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400 sm:px-5">
          <span>Document intelligence workspace</span>
          <span className="font-semibold text-slate-600">Ready to explore</span>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex lg:-left-8">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Check size={19} />
        </span>
        <div>
          <p className="text-xs font-bold text-slate-900">Traceable answers</p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            Evidence at your fingertips
          </p>
        </div>
      </div>
    </div>
  );
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-slate-900">
      {/* Header */}
      <header className="relative z-30 border-b border-slate-100 bg-white">
        <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Brand />

          <div className="hidden items-center gap-9 md:flex">
            <a href="#features" className="text-sm font-medium text-slate-600 transition hover:text-violet-700">
              Features
            </a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition hover:text-violet-700">
              How it works
            </a>
            <a href="#about" className="text-sm font-medium text-slate-600 transition hover:text-violet-700">
              About
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/documents"
              className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Open workspace
            </Link>
            <Link
              to="/documents"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
            >
              Get started <ArrowUpRight size={16} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>

        {menuOpen && (
          <div className="absolute left-0 right-0 top-full border-b border-slate-200 bg-white p-5 shadow-xl md:hidden">
            <div className="flex flex-col gap-1">
              {[
                ["Features", "#features"],
                ["How it works", "#how-it-works"],
                ["About", "#about"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {label}
                </a>
              ))}
              <Link
                to="/documents"
                onClick={closeMenu}
                className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white"
              >
                Open DocuMind <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Split hero */}
        <section className="relative isolate px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-40 -top-32 h-[520px] w-[520px] rounded-full bg-violet-100/70 blur-3xl" />
            <div className="absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-blue-50 blur-3xl" />
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-[0.88fr_1.12fr] md:gap-8 lg:gap-14">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 shadow-sm">
                <Sparkles size={14} />
                A smarter way to explore documents
              </div>

              <h1 className="mt-7 text-[2.7rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-slate-950 sm:text-5xl lg:text-[3.8rem]">
                Your documents hold answers.
                <span className="mt-2 block text-violet-700">
                  Find them with AI.
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-8 text-slate-600 sm:text-lg">
                Stop searching through hundreds of pages. Ask questions about
                your PDFs, discover relevant insights, and trace every answer
                back to its source.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700"
                >
                  Explore DocuMind <ArrowRight size={17} />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-violet-200 hover:text-violet-700"
                >
                  See how it works
                </a>
              </div>

              <div className="mt-9 flex flex-wrap gap-x-5 gap-y-3 border-t border-slate-200 pt-6">
                {["PDF-based research", "Source-linked answers", "AI retrieval"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Check size={14} className="text-emerald-600" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="min-w-0 pt-2 md:pl-2 lg:pl-4">
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* Compact value strip */}
        <section className="border-y border-slate-100 bg-slate-50/80 px-5 py-7 sm:px-8 lg:px-10">
          <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3 sm:gap-4">
            {[
              { icon: FileText, title: "Document-first", text: "Your PDFs, one workspace" },
              { icon: Zap, title: "Context-aware", text: "Relevant information retrieved" },
              { icon: ShieldCheck, title: "Evidence-focused", text: "Answers linked to sources" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center justify-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm">
                    <Icon size={19} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">
                  Everything in one place
                </p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                  Research that goes beyond search.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-slate-600">
                From finding a passage to understanding the bigger picture,
                DocuMind keeps your research connected to its sources.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-slate-900/5"
                  >
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorStyles[feature.color]}`}>
                      <Icon size={21} />
                    </span>
                    <h3 className="mt-5 text-base font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="how-it-works" className="scroll-mt-20 bg-slate-950 px-5 py-20 text-white sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">
                A simple workflow
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Three steps to clearer answers.
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-400">
                Bring your documents, ask what matters, and follow the evidence.
              </p>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {workflow.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                        <Icon size={21} />
                      </span>
                      <span className="text-xs font-bold tracking-widest text-slate-500">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-6 text-lg font-bold text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      {step.description}
                    </p>
                    {index !== workflow.length - 1 && (
                      <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-violet-300 md:block" size={22} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section id="about" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 rounded-3xl bg-violet-50 px-7 py-12 sm:px-12 md:flex-row">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Research with clarity
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Make every document easier to understand.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">
                Bring your PDFs into one workspace and start exploring their
                information with AI-powered assistance.
              </p>
            </div>
            <Link
              to="/documents"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700"
            >
              Get started <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 px-5 py-7 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Brand />
          <p className="text-xs text-slate-500">
            Document &amp; Research Intelligence Engine
          </p>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} DocuMind
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;