import { googleAccessToken, auth } from './firebase';

const ADMIN_EMAIL = 'trinhhoc279abc1@gmail.com';
const DRIVE_FILE_PREFIX = 'mi_cloud_backup_';

export interface DriveBackupInfo {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

const checkAdminAuth = (): boolean => {
  if (!auth.currentUser || auth.currentUser.email !== ADMIN_EMAIL) {
    console.error("Permission denied: Google Drive backup operations are restricted to the owner account.");
    return false;
  }
  return true;
};

export const listBackups = async (limit = 20): Promise<DriveBackupInfo[]> => {
  if (!googleAccessToken || !checkAdminAuth()) return [];

  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name contains '${DRIVE_FILE_PREFIX}' and trashed=false&orderBy=modifiedTime desc&pageSize=${limit}&fields=files(id, name, modifiedTime, size)`,
      {
        headers: {
          Authorization: `Bearer ${googleAccessToken}`,
        },
      }
    );

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error("Error listing backups:", error);
    return [];
  }
};

export const findBackupFile = async (): Promise<DriveBackupInfo | null> => {
  const backups = await listBackups(1);
  return backups.length > 0 ? backups[0] : null;
};

export const saveToDrive = async (content: unknown): Promise<boolean> => {
  if (!googleAccessToken || !checkAdminAuth()) {
    console.warn("No Google access token available or not an admin.");
    return false;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${DRIVE_FILE_PREFIX}${timestamp}.json`;

  const metadata = {
    name: fileName,
    mimeType: 'application/json',
  };

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  formData.append(
    'file',
    new Blob([JSON.stringify(content)], { type: 'application/json' })
  );

  try {
    const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${googleAccessToken}`,
      },
      body: formData,
    });

    if (response.ok) {
      // Prune old backups to keep only 20
      const backups = await listBackups(50); // Get more to be sure
      if (backups.length > 20) {
        const toDelete = backups.slice(20);
        for (const file of toDelete) {
          await deleteFromDrive(file.id);
        }
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error saving to Drive:", error);
    return false;
  }
};

export const deleteFromDrive = async (fileId: string): Promise<boolean> => {
  if (!googleAccessToken || !checkAdminAuth()) return false;

  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${googleAccessToken}`,
        },
      }
    );
    return response.ok;
  } catch (error) {
    console.error("Error deleting from Drive:", error);
    return false;
  }
};

export const loadFromDrive = async (fileId: string): Promise<unknown | null> => {
  if (!googleAccessToken || !checkAdminAuth()) return null;

  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${googleAccessToken}`,
        },
      }
    );

    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error("Error loading from Drive:", error);
    return null;
  }
};
