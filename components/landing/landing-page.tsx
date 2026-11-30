import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, LifeBuoy, PiggyBank, Plus, Target, Wallet, type LucideIcon } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { getTranslator, type Language, type MessageKey } from "@/lib/i18n";
import { BudgetPreview, CalculationPreview, GoalPreview, PklPreview, WalletPreview } from "./product-preview";

const questions: { question: MessageKey; answer: MessageKey }[] = [
  {
    question: "Is Dompetin only for PKL interns?",
    answer: "No. Dompetin is for students, interns, first-job earners, and anyone making their money last until the next income.",
  },
  {
    question: "Does Dompetin connect to my bank?",
    answer: "No. You record income, expenses, and transfers yourself. Your Dompetin wallets help you track money; they do not move money between real accounts.",
  },
  {
    question: "How is my daily spending limit calculated?",
    answer: "Dompetin takes your available balance after reserved savings and emergency funds, then divides it by the days until your next income. Today's recorded spending is subtracted from that limit. You can inspect the breakdown in Survival Mode.",
  },
  {
    question: "What if I do not know my next income date?",
    answer: "You can still record transactions, set budgets, and track savings. Add your next income date when you know it to see your daily limit. A runway estimate is available when there is enough spending history or a daily baseline.",
  },
  {
    question: "Does a savings goal move my money?",
    answer: "No. A goal reserves an amount in your spending calculations. Your money stays in its original wallet, and you record contributions or withdrawals to update that reservation.",
  },
];

const steps: { title: MessageKey; description: MessageKey; icon: LucideIcon }[] = [
  { title: "Bring your wallets together.", description: "Add your cash, bank, or e-wallet and its opening balance.", icon: Wallet },
  { title: "Give your money a plan.", description: "Set your next income date and reserve money for what matters.", icon: CalendarDays },
  { title: "Record it. Know your limit.", description: "Record your spending and check what is still safe for today.", icon: Plus },
];

export function LandingPage({ language, signedIn }: { language: Language; signedIn: boolean }) {
  const t = getTranslator(language);
  const destination = signedIn ? "/dashboard" : "/register";
  const action = signedIn ? t("Open dashboard") : t("Start managing your money");

  return (
    <div className="isolate min-h-dvh bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <a href="#main-content" className="sr-only rounded-sm border-2 border-border bg-primary px-4 py-3 font-bold text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50">{t("Skip to content")}</a>
      <header className="border-b-2 border-border bg-background">
        <div className="mx-auto flex min-h-20 max-w-[1200px] items-center justify-between gap-3 px-4 py-4 md:px-6 xl:px-0">
          <Link href="/" aria-label={t("Dompetin home")} className="shrink-0 rounded-sm border-[3px] border-border bg-primary px-3 py-1 font-display text-xl font-bold text-primary-foreground shadow-sm sm:text-2xl">Dompetin</Link>
          <nav aria-label={t("Landing navigation")} className="hidden items-center gap-6 md:flex">
            <a href="#fitur" className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-primary">{t("Features")}</a>
            <a href="#cara-kerja" className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-primary">{t("How it works")}</a>
            <a href="#faq" className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-primary">{t("FAQ")}</a>
          </nav>
          <div className="flex items-center gap-3 sm:gap-5">
            {!signedIn && <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-bold underline decoration-2 underline-offset-4 sm:text-base">{t("Log in")}</Link>}
            <Link href={destination} className={buttonStyles({ className: "px-3 text-sm sm:px-4 sm:text-base" })}>
              {signedIn ? t("Dashboard") : t("Get started")}<ArrowUpRight className="hidden size-4 sm:block" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-2 lg:gap-12 xl:px-0">
          <div className="min-w-0">
            <h1 id="hero-title" className="max-w-[15ch] text-balance font-display text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl">
              {t("Today, how much is")}<br />
              <span className="mt-2 inline-block bg-primary px-2 pb-1 text-primary-foreground">{t("safe to spend?")}</span>
            </h1>
            <p className="mt-6 max-w-[44ch] text-pretty text-base leading-relaxed sm:text-lg">{t("Track expenses, set savings aside, and know your daily spending limit until your next income.")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link id="hero-action" href={destination} className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}>{action}<ArrowUpRight className="size-5 shrink-0" aria-hidden /></Link>
              <a href="#cara-kerja" className="inline-flex min-h-11 items-center gap-2 font-bold underline decoration-2 underline-offset-4">{t("See how it works")}<ArrowDown className="size-4" aria-hidden /></a>
            </div>
            <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground"><Check className="mt-0.5 size-4 shrink-0" aria-hidden />{t("For allowance, internship pay, salary, and irregular income.")}</p>
          </div>
          <PklPreview language={language} />
        </section>

        <div className="border-y-2 border-border bg-surface">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-5 font-display text-lg font-bold md:px-6 md:text-xl xl:px-0">
            <p className="flex items-center gap-3"><Wallet className="size-5" aria-hidden />{t("Know where it goes.")}</p>
            <p className="flex items-center gap-3"><LifeBuoy className="size-5" aria-hidden />{t("Know your limit.")}</p>
            <p className="flex items-center gap-3"><Target className="size-5" aria-hidden />{t("Keep your plans moving.")}</p>
          </div>
        </div>

        <section id="cara-kerja" aria-labelledby="pkl-title" className="scroll-mt-8 border-b-2 border-border bg-primary text-primary-foreground">
          <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-2 lg:gap-16 xl:px-0">
            <div>
              <h2 id="pkl-title" className="max-w-[16ch] text-balance font-display text-3xl leading-tight font-bold sm:text-4xl">{t("A balance is not a spending plan.")}</h2>
              <p className="mt-5 max-w-[46ch] leading-relaxed">{t("Some money already has a job. Your savings and emergency fund should not look like lunch money.")}</p>
              <p className="mt-4 max-w-[46ch] leading-relaxed">{t("Survival Mode turns the money that is actually available into a daily limit, based on when your next income arrives.")}</p>
              <p className="mt-6 flex items-start gap-3 font-bold"><span className="flex size-6 shrink-0 items-center justify-center rounded-sm border-2 border-border bg-success"><Check className="size-4" aria-hidden /></span>{t("A clear number, with a breakdown you can inspect.")}</p>
            </div>
            <CalculationPreview language={language} />
          </div>
        </section>

        <section id="fitur" aria-labelledby="features-title" className="mx-auto max-w-[1200px] scroll-mt-8 px-4 py-12 md:px-6 md:py-16 xl:px-0">
          <div className="max-w-2xl">
            <h2 id="features-title" className="text-balance font-display text-3xl leading-tight font-bold sm:text-4xl">{t("More than a balance. A way forward.")}</h2>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-muted-foreground">{t("A few useful habits. One place to keep them together.")}</p>
          </div>
          <div className="mt-10 grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <Wallet className="size-8" aria-hidden />
              <h3 className="mt-4 font-display text-2xl font-bold">{t("Different wallets. One clear picture.")}</h3>
              <p className="mt-4 max-w-[46ch] leading-relaxed text-muted-foreground">{t("Cash in your pocket, money in the bank, and your e-wallet. Track income, expenses, and transfers without losing the bigger picture.")}</p>
              <p className="mt-5 flex items-start gap-2 text-sm font-bold"><Check className="mt-0.5 size-4 shrink-0" aria-hidden />{t("Moving money between wallets is not spending.")}</p>
            </div>
            <WalletPreview language={language} />
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <article className="min-w-0 rounded-sm border-2 border-border bg-accent p-5 text-accent-foreground shadow-md sm:p-6">
              <PiggyBank className="size-8" aria-hidden />
              <h3 className="mt-4 font-display text-2xl font-bold">{t("Give spending a boundary.")}</h3>
              <p className="mt-3 leading-relaxed">{t("Set monthly budgets and see how much room is left, before another small purchase adds up.")}</p>
              <BudgetPreview language={language} />
            </article>
            <article className="min-w-0 rounded-sm border-2 border-border bg-secondary p-5 text-secondary-foreground shadow-md sm:p-6">
              <Target className="size-8" aria-hidden />
              <h3 className="mt-4 font-display text-2xl font-bold">{t("Make room for what matters.")}</h3>
              <p className="mt-3 leading-relaxed">{t("A course, a laptop, or your next big plan. Reserve savings so your daily limit respects your goals.")}</p>
              <GoalPreview language={language} />
            </article>
          </div>
        </section>

        <section aria-labelledby="start-title" className="border-y-2 border-border bg-surface">
          <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 md:py-16 xl:px-0">
            <h2 id="start-title" className="text-balance font-display text-3xl font-bold sm:text-4xl">{t("Start with the money you have.")}</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <div className="flex items-center gap-4">
                    <span className="flex size-11 items-center justify-center rounded-sm border-2 border-border bg-primary font-display text-xl font-bold text-primary-foreground shadow-sm">{index + 1}</span>
                    <step.icon className="size-6" aria-hidden />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold">{t(step.title)}</h3>
                  <p className="mt-3 max-w-[34ch] leading-relaxed text-muted-foreground">{t(step.description)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="mx-auto grid max-w-[1200px] scroll-mt-8 gap-8 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-16 xl:px-0">
          <div>
            <h2 id="faq-title" className="text-balance font-display text-3xl leading-tight font-bold sm:text-4xl">{t("Good questions. Clear answers.")}</h2>
            <p className="mt-4 max-w-[32ch] leading-relaxed text-muted-foreground">{t("Get to know Dompetin before your first transaction.")}</p>
          </div>
          <div className="divide-y-2 divide-border border-y-2 border-border">
            {questions.map((item) => (
              <details key={item.question} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-bold [&::-webkit-details-marker]:hidden">
                  <span>{t(item.question)}</span><ChevronDown className="size-5 shrink-0 group-open:rotate-180" aria-hidden />
                </summary>
                <p className="max-w-[62ch] pb-5 leading-relaxed text-muted-foreground">{t(item.answer)}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="closing-title" className="border-y-[3px] border-border bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-4 py-12 md:px-6 md:py-16 lg:flex-row lg:items-center lg:gap-12 xl:px-0">
            <div>
              <h2 id="closing-title" className="max-w-[20ch] text-balance font-display text-3xl leading-tight font-bold sm:text-4xl">{t("Know your limit. Keep your plans moving.")}</h2>
              <p className="mt-4 max-w-[48ch] leading-relaxed">{t("Your money does not need to be a guessing game. Start with one wallet and one transaction.")}</p>
            </div>
            <Link href={destination} className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full shrink-0 sm:w-auto" })}>{signedIn ? t("Open dashboard") : t("Create your account")}<ArrowRight className="size-5" aria-hidden /></Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6 xl:px-0">
        <div><Link href="/" className="inline-flex min-h-11 items-center font-display text-xl font-bold">Dompetin</Link><p className="mt-1 text-sm text-muted-foreground">{t("Small habits. Clearer finances.")}</p></div>
        <nav aria-label={t("Footer navigation")} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-bold">
          <a href="#fitur" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4">{t("Features")}</a>
          <a href="#faq" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4">{t("FAQ")}</a>
          <Link href={signedIn ? "/dashboard" : "/login"} className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4">{signedIn ? t("Dashboard") : t("Log in")}</Link>
        </nav>
      </footer>
    </div>
  );
}
