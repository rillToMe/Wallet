import Link from "next/link";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { getTranslations } from "@/lib/i18n/server";
import { enumLabel, isMessageKey, type Translator } from "@/lib/i18n";
import { ActionForm, ConfirmAction } from "@/components/ui/action-form";
import { Field, FieldGroup } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { COLOR_TOKENS, ICON_NAMES } from "@/lib/icons";
import { archiveCategoryAction, deleteCategoryAction, saveCategoryAction } from "./actions";

export const instant = false;

export default async function CategoriesPage() {
  const t = await getTranslations();
  const categories = await prisma.category.findMany({ where: { userId: await requireUserId() }, orderBy: [{ kind: "asc" }, { name: "asc" }] });
  return <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
    <Link className="font-bold underline" href="/settings">{t("Settings")}</Link><h1 className="my-6 font-display text-3xl font-bold">{t("Categories")}</h1>
    <section className="rounded-sm border-2 border-border bg-surface p-4 shadow-md"><h2 className="mb-4 font-display text-xl font-bold">{t("New category")}</h2><ActionForm action={saveCategoryAction.bind(null, null)} label={t("Create category")} reset><CategoryFields t={t} /></ActionForm></section>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{categories.map((category) => <section key={category.id} className="min-w-0 rounded-sm border-2 border-border bg-surface p-4 shadow-md">
      <h2 className="font-display text-xl font-bold">{category.name}</h2><p className="mt-1 text-sm">{enumLabel(category.kind, t)} · {t(category.archivedAt ? "Archived" : "Active")}</p>
      <details className="mt-4"><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("Edit category")}</summary><ActionForm action={saveCategoryAction.bind(null, category.id)}><CategoryFields category={category} t={t} /></ActionForm></details>
      <div className="mt-4 flex flex-wrap gap-3"><ActionForm action={archiveCategoryAction.bind(null, category.id, !category.archivedAt)} label={t(category.archivedAt ? "Unarchive" : "Archive")} /><ConfirmAction action={deleteCategoryAction.bind(null, category.id)} label={t("Delete unused category")} description={t("Delete this category permanently? Categories in use must be archived or reassigned first.")} /></div>
      <details className="mt-4"><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("Reassign and delete")}</summary><p className="mb-3 text-sm">{t("Move transaction, bill and recurring references to another category. Remove related category budgets first.")}</p>
        <ActionForm action={deleteCategoryAction.bind(null, category.id)} label={t("Reassign and delete")} danger>
          <FieldGroup label={t("Replacement")}><Select name="replacementId" required><option value="">{t("Choose a category")}</option>{categories.filter((item) => item.id !== category.id && item.kind === category.kind && !item.archivedAt).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FieldGroup>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" required />{t("I confirm permanent deletion after reassignment.")}</label>
        </ActionForm>
      </details>
    </section>)}</div>
  </main>;
}

function CategoryFields({ category, t }: { category?: { name: string; kind: string; icon: string; color: string }; t: Translator }) {
  return <>
    <Field label={t("Name")} name="name" required maxLength={80} defaultValue={category?.name} />
    <FieldGroup label={t("Kind")}><Select name="kind" defaultValue={category?.kind ?? "EXPENSE"}><option value="EXPENSE" disabled={category?.kind === "INCOME"}>{t("Expense")}</option><option value="INCOME" disabled={category?.kind === "EXPENSE"}>{t("Income")}</option></Select></FieldGroup>
    <FieldGroup label={t("Icon")}><Select name="icon" defaultValue={category?.icon ?? "shapes"}>{ICON_NAMES.map((icon) => <option key={icon} value={icon}>{isMessageKey(icon) ? t(icon) : icon}</option>)}</Select></FieldGroup>
    <FieldGroup label={t("Color")}><Select name="color" defaultValue={category?.color ?? "yellow"}>{COLOR_TOKENS.map((color) => <option key={color} value={color}>{t(color)}</option>)}</Select></FieldGroup>
  </>;
}
