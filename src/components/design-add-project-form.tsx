"use client";

import { useActionState, useState } from "react";
import { addProject } from "@/app/actions";
import { FolderPickerDialog } from "@/components/folder-picker-dialog";
import { FolderOpenGlyph, PlusGlyph } from "@/components/icons";

/**
 * The `du-an` design's add-project form — a faithful port of the mockup's
 * `<form class="grid grid-cols-1 lg:grid-cols-12 …">` (name · path +
 * `Chọn thư mục…` · submit). The `<form>` stays native (posts the `addProject`
 * Server Action); spacing/typography come from the design tokens in
 * `globals.css`, not the Astryx primitives, so the row matches the mockup.
 */
export function DesignAddProjectForm() {
  const [state, action, pending] = useActionState(addProject, undefined);
  const [name, setName] = useState("");
  const [folder, setFolder] = useState("");
  const [open, setOpen] = useState(false);

  const error = state?.error;

  const fieldClass =
    "w-full px-4 py-2 rounded-sm bg-surface-page text-ink border border-outline-soft font-medium text-sm placeholder:text-ink-soft focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none";

  return (
    <form action={action} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
      <div className="lg:col-span-3 flex flex-col gap-1">
        <label htmlFor="design-project-name" className="text-[13px] leading-[18px] font-semibold text-ink">
          Tên (tuỳ chọn)
        </label>
        <input
          id="design-project-name"
          type="text"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên dự án"
          className={fieldClass}
        />
      </div>

      <div className="lg:col-span-6 flex flex-col gap-1">
        <label htmlFor="design-project-path" className="text-[13px] leading-[18px] font-semibold text-ink">
          Đường dẫn dự án
        </label>
        <div className="flex items-center gap-2">
          <input
            id="design-project-path"
            type="text"
            name="path"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="/Users/me/Work/my-project"
            className={`flex-1 min-w-0 px-4 py-2 rounded-sm bg-surface-page text-ink border border-outline-soft font-code text-xs placeholder:text-ink-soft focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
              error ? "border-error-ink" : "border-outline-soft"
            }`}
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-sm bg-surface-card text-ink border border-outline-soft text-[13px] leading-[18px] font-semibold transition-colors duration-150 ease-out hover:bg-surface-low hover:border-outline shrink-0"
          >
            <FolderOpenGlyph />
            Chọn thư mục...
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[13px] leading-5 text-error-ink">
            {error}
          </p>
        )}
      </div>

      <div className="lg:col-span-3 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary text-[13px] leading-[18px] font-semibold transition-colors duration-150 ease-out hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          <PlusGlyph />
          {pending ? "Đang thêm…" : "Thêm dự án"}
        </button>
      </div>

      <FolderPickerDialog
        isOpen={open}
        onOpenChange={setOpen}
        initialPath={folder}
        onSelect={setFolder}
      />
    </form>
  );
}