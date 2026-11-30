import type {
  ProjectSubmission,
  SiteSettings,
  SubmissionFormInput,
  SubmissionStatus,
} from './portalLogic';

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

export interface PublicConfigResponse {
  ok: boolean;
  settings?: SiteSettings;
  featured?: ProjectSubmission[];
  error?: string;
}

export interface AdminListResponse {
  ok: boolean;
  settings?: SiteSettings;
  submissions?: ProjectSubmission[];
  error?: string;
}

export async function fetchPublicConfig(scriptUrl: string): Promise<PublicConfigResponse> {
  const target = `${scriptUrl.trim()}?action=publicConfig`;
  const res = await fetch(target, {method: 'GET', redirect: 'follow'});
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as PublicConfigResponse;
}

export async function fetchAdminSubmissions(
  scriptUrl: string,
  adminToken: string,
): Promise<AdminListResponse> {
  const target = `${scriptUrl.trim()}?action=listSubmissions&token=${encodeURIComponent(adminToken)}`;
  const res = await fetch(target, {method: 'GET', redirect: 'follow'});
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as AdminListResponse;
}

async function postAppsScript<T>(scriptUrl: string, payload: Record<string, unknown>): Promise<T> {
  // Sending JSON as text/plain avoids CORS preflight OPTIONS failure on Google Apps Script Web Apps
  const res = await fetch(scriptUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: {'Content-Type': 'text/plain;charset=utf-8'},
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function postProjectSubmission(
  scriptUrl: string,
  data: SubmissionFormInput,
): Promise<{ok: boolean; submission?: ProjectSubmission; error?: string}> {
  return postAppsScript(scriptUrl, {action: 'submit', data});
}

export async function postUpdateSettings(
  scriptUrl: string,
  token: string,
  settings: SiteSettings,
): Promise<{ok: boolean; settings?: SiteSettings; error?: string}> {
  return postAppsScript(scriptUrl, {action: 'updateSettings', token, settings});
}

export async function postUpdateSubmission(
  scriptUrl: string,
  token: string,
  id: string,
  patch: {status?: SubmissionStatus; featured?: boolean},
): Promise<{ok: boolean; submission?: ProjectSubmission; error?: string}> {
  return postAppsScript(scriptUrl, {
    action: 'updateSubmission',
    token,
    id,
    ...patch,
  });
}

export async function postDeleteSubmission(
  scriptUrl: string,
  token: string,
  id: string,
): Promise<{ok: boolean; deletedId?: string; error?: string}> {
  return postAppsScript(scriptUrl, {action: 'deleteSubmission', token, id});
}
