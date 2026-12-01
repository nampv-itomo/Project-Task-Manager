"use client";

import { useEffect, useState, useTransition } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { List, ListItem } from "@astryxdesign/core/List";
import { listDirs, type DirListing } from "@/app/actions";
import { FolderIcon } from "@/components/icons";

/** Browses folders of the machine running the server (macOS/Linux) and returns the chosen absolute path. */
export function FolderPickerDialog({
  isOpen,
  onOpenChange,
  initialPath,
  onSelect,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  initialPath: string;
  onSelect: (path: string) => void;
}) {
  const [listing, setListing] = useState<DirListing>();
  const [loading, start] = useTransition();

  function go(dir?: string) {
    start(async () => setListing(await listDirs(dir)));
  }

  useEffect(() => {
    if (isOpen) go(initialPath || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when opened
  }, [isOpen]);

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={560} purpose="form" maxHeight="calc(100dvh - 20px)">
      <DialogHeader title="Chọn thư mục dự án" onOpenChange={onOpenChange} />
      <Stack gap={2} className="flex-1 min-h-80 overflow-auto">
        <HStack gap={2} align="center" wrap="nowrap">
          <Button
            variant="secondary"
            label="Lên"
            isDisabled={!listing?.parent || loading}
            onClick={() => go(listing?.parent ?? undefined)}
          />
          <Text type="code" size="sm" maxLines={1}>
            {listing?.dir ?? "…"}
          </Text>
        </HStack>
        {listing?.error ? <Text color="secondary">{listing.error}</Text> : null}
        {listing && !listing.error && listing.entries.length === 0 ? (
          <Text color="secondary">Không có thư mục con.</Text>
        ) : null}
        <List hasDividers density="compact">
          {(listing?.entries ?? []).map((name) => (
            <ListItem
              key={name}
              label={name}
              startContent={<FolderIcon />}
              onClick={() => go(`${listing!.dir.replace(/\/$/, "")}/${name}`)}
            />
          ))}
        </List>
      </Stack>
      <Stack gap={2}>
        <HStack gap={2} justify="end">
          <Button variant="secondary" label="Huỷ" onClick={() => onOpenChange(false)} />
          <Button
            variant="primary"
            label="Chọn thư mục này"
            isDisabled={!listing || !!listing.error}
            onClick={() => {
              onSelect(listing!.dir);
              onOpenChange(false);
            }}
          />
        </HStack>
      </Stack>
    </Dialog>
  );
}
