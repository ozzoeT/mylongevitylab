import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { QuestionnaireForm } from "@/components/QuestionnaireForm";

export const metadata: Metadata = { title: "Questionario" };

export default async function QuestionnairePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <p className="eyebrow">{user.questionnaire ? "Aggiorna il profilo" : "Primo passo"}</p>
      <h1 className="mt-4 text-4xl md:text-5xl text-forest">Raccontami da dove parti.</h1>
      <p className="mt-4 text-ink/75 max-w-xl">
        Cinque domande per scegliere la categoria e i video giusti per te. Puoi modificarle quando vuoi: il percorso si
        aggiorna di conseguenza.
      </p>
      <div className="mt-12">
        <QuestionnaireForm initial={user.questionnaire} />
      </div>
    </div>
  );
}
