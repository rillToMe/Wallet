import { requireUserId } from "@/lib/auth/session";
import { getGoals } from "@/lib/services/goals";
import { getFinanceSnapshot } from "@/lib/services/finance";
import { aggregateToBase } from "@/lib/domain/currency";
import { ActionForm } from "@/components/ui/action-form";
import { GoalFields } from "@/components/goals/goal-fields";
import { GoalCard } from "@/components/goals/goal-card";
import { saveGoalAction } from "./actions";

export default async function GoalsPage() {
  const userId = await requireUserId();
  const [goals, snapshot] = await Promise.all([getGoals(userId), getFinanceSnapshot(userId)]);
  const reserved = aggregateToBase(goals.filter((goal) => goal.status === "ACTIVE").map((goal) => ({ minor: BigInt(goal.current), currency: goal.currency })), snapshot.user.baseCurrency, snapshot.rates).total;
  return <main className="mx-auto w-full max-w-6xl p-4 md:p-8"><h1 className="font-display text-3xl font-bold">Savings goals</h1><p className="mt-2 text-sm">Goals reserve money in calculations; they don&apos;t move it between accounts.</p>{reserved !== null && snapshot.balance.total !== null && reserved > snapshot.balance.total && <p role="alert" className="mt-4 rounded-sm border-2 border-danger bg-surface p-4 font-bold">Warning: active goals reserve more than your total balance. No amounts have been changed.</p>}<details className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md" open={goals.length === 0}><summary className="flex min-h-11 cursor-pointer items-center font-display text-xl font-bold">Create a savings goal</summary><div className="mt-4"><ActionForm action={saveGoalAction.bind(null, null)} label="Create goal" reset><GoalFields currency={snapshot.user.baseCurrency} locale={snapshot.user.locale} /></ActionForm></div></details><div className="mt-6 grid gap-4 md:grid-cols-2">{goals.map((goal) => <GoalCard key={goal.id} goal={goal} locale={snapshot.user.locale} />)}</div>{goals.length === 0 && <p className="mt-6">No savings goals yet. Create a goal to reserve part of your money.</p>}</main>;
}
