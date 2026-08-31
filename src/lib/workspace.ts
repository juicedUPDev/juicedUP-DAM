import { getAccessToken } from './firebase';

export async function exportToGoogleSheets(assets: any[]) {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated');

  // Create a new spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: `Asset Lifecycle Export - ${new Date().toLocaleDateString()}`,
      },
    }),
  });

  if (!createRes.ok) throw new Error('Failed to create spreadsheet');
  const sheet = await createRes.json();
  const spreadsheetId = sheet.spreadsheetId;
  const sheetUrl = sheet.spreadsheetUrl;

  // Prepare data
  const headers = ['ID', 'Title', 'Status', 'Phase', 'Designer', 'Role', 'Format', 'Project', 'Version', 'Progress', 'Updated At', 'Files Attached'];
  const rows = assets.map(a => [
    a.id,
    a.title,
    a.status,
    a.phase || '',
    a.designer,
    a.designerRole,
    a.format,
    a.project,
    a.version,
    `${a.progress}%`,
    a.updatedAt,
    a.files.length.toString()
  ]);

  const body = {
    values: [headers, ...rows],
  };

  // Write data
  const writeRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:L?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!writeRes.ok) throw new Error('Failed to write to spreadsheet');

  return sheetUrl;
}

export async function searchDriveFiles(query: string = '') {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated');

  let url = 'https://www.googleapis.com/drive/v3/files?fields=files(id,name,mimeType,size,modifiedTime)&pageSize=10';
  if (query) {
    url += `&q=name contains '${query.replace(/'/g, "\\'")}'`;
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Failed to fetch Drive files');
  
  const data = await res.json();
  return data.files || [];
}
