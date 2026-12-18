"use server";

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { revalidatePath } from "next/cache";
import { deleteProject, insertProject, updateProject } from "@/lib/db";

export type AddProjectState = { error?: string } | undefined;

export async function addProject(
  _prev: AddProjectState,
  formData: FormData,
): Promise<AddProjectState> {
  let rawPath = String(formData.get("path") ?? "").trim();
  if (!rawPath) return { error: "Vui lòng nhập đường dẫn dự án." };
  if (rawPath === "~" || rawPath.startsWith("~/")) {
    rawPath = path.join(os.homedir(), rawPath.slice(1));
  }
  if (!path.isAbsolute(rawPath)) {
    return { error: "Đường dẫn phải là đường dẫn tuyệt đối." };
  }
  const projectPath = path.resolve(rawPath);
  if (!fs.existsSync(projectPath) || !fs.statSync(projectPath).isDirectory()) {
    return { error: "Thư mục không tồn tại." };
  }
  const name =
    String(formData.get("name") ?? "").trim() || path.basename(projectPath);
  try {
    insertProject(name, projectPath);
  } catch (e) {
    if ((e as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { error: "Đường dẫn này đã được thêm." };
    }
    throw e;
  }
  revalidatePath("/");
}

/** Expands `~` and validates the path the same way `addProject` does. */
function resolveProjectPath(raw: string): { path?: string; error?: string } {
  let rawPath = raw.trim();
  if (!rawPath) return { error: "Vui lòng nhập đường dẫn dự án." };
  if (rawPath === "~" || rawPath.startsWith("~/")) {
    rawPath = path.join(os.homedir(), rawPath.slice(1));
  }
  if (!path.isAbsolute(rawPath)) {
    return { error: "Đường dẫn phải là đường dẫn tuyệt đối." };
  }
  const projectPath = path.resolve(rawPath);
  if (!fs.existsSync(projectPath) || !fs.statSync(projectPath).isDirectory()) {
    return { error: "Thư mục không tồn tại." };
  }
  return { path: projectPath };
}

export async function updateProjectAction(
  _prev: AddProjectState,
  formData: FormData,
): Promise<AddProjectState> {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { error: "Dự án không hợp lệ." };
  const { path: projectPath, error } = resolveProjectPath(
    String(formData.get("path") ?? ""),
  );
  if (error || !projectPath) return { error };
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Vui lòng nhập tên dự án." };
  try {
    updateProject(id, name, projectPath);
  } catch (e) {
    if ((e as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { error: "Đường dẫn này đã được thêm." };
    }
    throw e;
  }
  revalidatePath("/");
  revalidatePath(`/projects/${id}`);
}

export async function removeProject(formData: FormData) {
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) deleteProject(id);
  revalidatePath("/");
}

export type DirListing = {
  dir: string;
  parent: string | null;
  entries: string[];
  error?: string;
};

/** Lists sub-folders of `dir` (default: home) on the machine running the server. Hidden folders skipped. */
export async function listDirs(dir?: string): Promise<DirListing> {
  const target = path.resolve(dir && path.isAbsolute(dir) ? dir : os.homedir());
  const parent = path.dirname(target) === target ? null : path.dirname(target);
  try {
    const entries = fs
      .readdirSync(target, { withFileTypes: true })
      .filter((d) => !d.name.startsWith(".") && (d.isDirectory() || (d.isSymbolicLink() && isDir(path.join(target, d.name)))))
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));
    return { dir: target, parent, entries };
  } catch {
    return { dir: target, parent, entries: [], error: "Không đọc được thư mục này." };
  }
}

function isDir(p: string) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}
