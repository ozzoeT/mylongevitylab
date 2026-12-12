"use client";

import { deleteVideo } from "@/app/actions/admin";

export function DeleteVideoButton({
  id,
  title,
  className = "text-sm text-clay-dark underline underline-offset-4 cursor-pointer",
  children = "Elimina",
}: {
  id: string;
  title: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <form
      action={deleteVideo.bind(null, id)}
      onSubmit={(e) => {
        if (!window.confirm(`Eliminare definitivamente "${title}"? Verrà tolto anche dagli allenamenti e non si può annullare.`)) {
          e.preventDefault();
        }
      }}
    >
      <button className={className}>{children}</button>
    </form>
  );
}
