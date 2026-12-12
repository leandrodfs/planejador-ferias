import { PlannerDatabase } from "./types.ts";

const DRIVE_FILE_NAME = "viagem-planner.json";

export async function findDriveFileId(accessToken: string): Promise<string | null> {
  const q = encodeURIComponent(`name = '${DRIVE_FILE_NAME}' and trashed = false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive search failed: ${err}`);
  }
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function readDriveFile(
  accessToken: string,
  fileId: string,
): Promise<PlannerDatabase> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive read failed: ${err}`);
  }
  return (await res.json()) as PlannerDatabase;
}

export async function createDriveFile(
  accessToken: string,
  data: PlannerDatabase,
): Promise<string> {
  const boundary = `viagem_boundary_${crypto.randomUUID()}`;
  const metadata = JSON.stringify({
    name: DRIVE_FILE_NAME,
    mimeType: "application/json",
  });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(data, null, 2)}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive create failed: ${err}`);
  }
  const created = (await res.json()) as { id: string };
  return created.id;
}

export async function updateDriveFile(
  accessToken: string,
  fileId: string,
  data: PlannerDatabase,
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data, null, 2),
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive update failed: ${err}`);
  }
}

export async function loadOrInitFromDrive(
  accessToken: string,
  fallbackLocal: PlannerDatabase,
): Promise<{ fileId: string; db: PlannerDatabase }> {
  const existingId = await findDriveFileId(accessToken);
  if (existingId) {
    const db = await readDriveFile(accessToken, existingId);
    return { fileId: existingId, db };
  }
  const createdId = await createDriveFile(accessToken, fallbackLocal);
  return { fileId: createdId, db: fallbackLocal };
}
