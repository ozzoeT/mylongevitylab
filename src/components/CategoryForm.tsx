"use client";

import { useActionState } from "react";
import { saveCategory } from "@/app/actions/admin";
import { GOALS } from "@/lib/options";
import type { Category } from "@/lib/db";
import { FormMessage, SubmitButton } from "./Form";

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action] = useActionState(saveCategory, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      {category && <input type="hidden" name="id" value={category.id} />}
      <div>
        <label className="label">Nome</label>
        <input name="name" className="input" required defaultValue={category?.name} />
      </div>
      <div>
        <label className="label">Descrizione</label>
        <textarea name="description" rows={2} className="input" defaultValue={category?.description} />
      </div>
      <div>
        <label className="label" htmlFor="primaryGoal">Obiettivo principale</label>
        <select id="primaryGoal" name="primaryGoal" className="input mb-4" required defaultValue={category?.goals[0]}>
          {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
        <p className="label">Altri obiettivi collegati</p>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <label key={g.value} className="choice !py-2 !px-3 text-sm">
              <input type="checkbox" name="goals" value={g.value} defaultChecked={category?.goals.includes(g.value)} />
              {g.label}
            </label>
          ))}
        </div>
      </div>
      <SubmitButton>{category ? "Salva" : "Crea categoria"}</SubmitButton>
    </form>
  );
}
