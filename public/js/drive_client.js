const GOOGLE_CLIENT_ID =
  "205186028804-cssn9jens6kh5vefh31nn726tdse7244.apps.googleusercontent.com";
const ALLOWED_EMAIL = "leandro.freitas.mkt@gmail.com";
const DRIVE_FILE_NAME = "viagem-planner.json";

export function requestBrowserGoogleToken() {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error("Google Identity Services ainda carregando. Tente novamente."));
      return;
    }
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: "openid email profile https://www.googleapis.com/auth/drive.file",
      callback: (resp) => {
        if (resp.error) reject(new Error(resp.error));
        else resolve(resp.access_token);
      },
    });
    client.requestAccessToken({ prompt: "consent" });
  });
}

export async function fetchBrowserUserInfo(accessToken) {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Falha ao obter perfil Google");
  const info = await res.json();
  if (info.email?.toLowerCase() !== ALLOWED_EMAIL.toLowerCase()) {
    throw new Error(`Acesso negado para ${info.email}`);
  }
  return info;
}

export async function findOrCreateBrowserDriveFile(accessToken) {
  const q = encodeURIComponent(`name = '${DRIVE_FILE_NAME}' and trashed = false`);
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!searchRes.ok) throw new Error("Falha ao buscar arquivo no Google Drive");
  const searchData = await searchRes.json();
  const fileId = searchData.files?.[0]?.id;
  if (!fileId) {
    throw new Error(
      "Arquivo viagem-planner.json não encontrado no seu Google Drive. Faça login primeiro no app local para sincronizá-lo ou importe um Backup JSON.",
    );
  }
  const readRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!readRes.ok) throw new Error("Falha ao ler viagem-planner.json do Drive");
  const db = await readRes.json();
  return { fileId, db };
}

export async function saveBrowserDriveFile(accessToken, fileId, db) {
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(db, null, 2),
    },
  );
  if (!res.ok) throw new Error("Erro ao salvar no Google Drive");
}
