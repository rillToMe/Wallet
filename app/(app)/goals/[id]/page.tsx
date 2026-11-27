import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { getGoals } from "@/lib/services/goals";
import { todayInTimezone } from "@/lib/domain/dates";
import { ActionForm, ConfirmAction } from "@/components/ui/action-form";
import { Field, FieldGroup, MoneyField } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { MoneyText } from "@/components/ui/money-text";
import { GoalCard } from "@/components/goals/goal-card";
import { GoalFields } from "@/components/goals/goal-fields";
import { addGoalEntryAction, saveGoalAction, setGoalStatusAction } from "../actions";

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;
  const [goals, user] = await Promise.all([getGoals(userId), prisma.user.findUniqueOrThrow({ where: { id: userId } })]);
  const goal = goals.find((item) => item.id === id);
  if (!goal) notFound();
  return <main className="mx-auto w-full max-w-4xl p-4 md:p-8"><Link href="/goals" className="font-bold underline">All goals</Link><h1 className="my-6 break-words font-display text-3xl font-bold">{goal.name}</h1><GoalCard goal={goal} locale={user.locale} /><p className="my-4 text-sm">{goal.description}</p>{goal.status === "ACTIVE" && <section className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md"><h2 className="mb-4 font-display text-xl font-bold">Contribute or withdraw</h2><ActionForm action={addGoalEntryAction.bind(null, id)} label="Record allocation" reset><FieldGroup label="Entry type"><Select name="type"><option value="CONTRIBUTION">Contribution</option><option value="WITHDRAWAL">Withdrawal</option></Select></FieldGroup><MoneyField label={`Amount (${goal.currency})`} name="amount" locale={user.locale} required /><Field label="Date" name="entryDate" type="date" required defaultValue={todayInTimezone(user.timezone).toISOString().slice(0, 10)} /><Field label="Note" name="note" maxLength={2000} /></ActionForm></section>}<details className="mt-6"><summary className="flex min-h-11 cursor-pointer items-center font-bold">Edit goal</summary><ActionForm action={saveGoalAction.bind(null, id)}><GoalFields currency={goal.currency} locale={user.locale} goal={goal} /></ActionForm></details><div className="mt-6 flex flex-wrap gap-3">{goal.status === "ACTIVE" && goal.canComplete && <ConfirmAction action={setGoalStatusAction.bind(null, id, "COMPLETED")} label="Complete goal" description="The target has been reached. Complete this goal and release its reservation from PKL calculations?" />}{goal.status !== "ARCHIVED" && <ConfirmAction action={setGoalStatusAction.bind(null, id, "ARCHIVED")} label="Archive goal" description="Archive this goal and release its reservation? Your allocation history will be preserved." />}{goal.status !== "ACTIVE" && <ActionForm action={setGoalStatusAction.bind(null, id, "ACTIVE")} label="Reactivate goal" />}</div><h2 className="mt-8 font-display text-xl font-bold">Allocation history</h2><ul className="mt-4 divide-y-2 divide-border">{goal.entries.map((entry) => <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-3"><span>{entry.entryDate} · {entry.note || (BigInt(entry.amountMinor) > 0n ? "Contribution" : "Withdrawal")}</span><MoneyText minor={entry.amountMinor} currency={goal.currency} locale={user.locale} /></li>)}</ul>{goal.entries.length === 0 && <p className="mt-4">No allocations recorded yet.</p>}</main>;
}
