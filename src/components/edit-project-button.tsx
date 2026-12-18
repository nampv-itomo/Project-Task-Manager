"use client";

import { useActionState, useState } from "react";
import { updateProjectAction, type AddProjectState } from "@/app/actions";
import { FolderPickerDialog } from "@/components/folder-picker-dialog";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Stack } from "@astryxdesign/core/Stack";

/**
 * Per-row edit affordance: opens a dialog with the project's name and path
 * pre-filled, posts `updateProjectAction` via a native `<form>` (same pattern
 * as `AddProjectForm`). The path field can also be filled through
 * `FolderPickerDialog`, mirroring the add-project flow.
 */
export function EditProjectButton({
  id,
  name,
  path,
}: {
  id: number;
  name: string;
  path: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [folder, setFolder] = useState(path);
  const [projectName, setProjectName] = useState(name);
  const [state, action, pending] = useActionState<
    AddProjectState,
    FormData
  >(updateProjectAction, undefined);

  function open() {
    setFolder(path);
    setIsOpen(true);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        label={`Chỉnh sửa dự án ${name}`}
        children="Sửa"
        onClick={open}
      />
      <Dialog isOpen={isOpen} onOpenChange={setIsOpen} purpose="form">
        <DialogHeader title="Chỉnh sửa dự án" onOpenChange={setIsOpen} />
        <form action={action}>
          <Stack gap={3}>
            <input type="hidden" name="id" value={id} />
            <TextInput
              label="Tên dự án"
              htmlName="name"
              value={projectName}
              onChange={setProjectName}
              width="100%"
            />
            <TextInput
              label="Đường dẫn dự án"
              htmlName="path"
              value={folder}
              onChange={setFolder}
              status={state?.error ? { type: "error", message: state.error } : undefined}
              containerClassName="flex-1 min-w-0"
            />
            <HStack gap={2} justify="end">
              <Button
                type="button"
                variant="secondary"
                label="Chọn thư mục…"
                onClick={() => setPickerOpen(true)}
              />
              <Button
                type="submit"
                variant="primary"
                isLoading={pending}
                label="Lưu thay đổi"
              />
            </HStack>
          </Stack>
        </form>
        <FolderPickerDialog
          isOpen={pickerOpen}
          onOpenChange={setPickerOpen}
          initialPath={folder}
          onSelect={setFolder}
        />
      </Dialog>
    </>
  );
}