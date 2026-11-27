import Link from "next/link";
import { MoneyText } from "@/components/ui/money-text";
import { StatusChip } from "@/components/ui/status-chip";
import type { PklData } from "@/lib/services/pkl";

export function PklCard({ data }: { data: PklData }) {
  return <section className="min-w-0 rounded-sm border-2 border-border bg-surface p-5 shadow-md"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-bold">PKL Survival Mode</h2><StatusChip status={data.status} /></div><p className="mt-4 text-sm font-bold uppercase">Safe to spend today</p><p className="mt-2 text-3xl"><MoneyText minor={data.safeToSpendToday} currency={data.currency} locale={data.locale} /></p>{data.daysRemaining === null ? <Link className="mt-3 inline-flex min-h-11 items-center font-bold underline" href="/settings#pkl">{data.incomeDateExpired ? "Update your next income date" : "Set your next income date"}</Link> : <p className="mt-3 text-sm">Daily limit: <MoneyText minor={data.dailyLimit} currency={data.currency} locale={data.locale} /> · {data.daysRemaining} days to income</p>}{data.available === null && <Link href="/settings#rates" className="mt-2 inline-flex min-h-11 items-center font-bold underline">Add missing exchange rates</Link>}<Link href="/pkl" className="mt-3 inline-flex min-h-11 items-center font-bold underline">View calculation and runway</Link></section>;
}
