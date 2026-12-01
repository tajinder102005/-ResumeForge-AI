import {
  ExtractedResume,
  JobDescriptionAnalysis,
  CandidateSkillVerificationItem,
  OptimizedResume,
  SystemStatus,
} from '../types';

const API_BASE = '';

export async function fetchSystemStatus(): Promise<SystemStatus> {
  const res = await fetch(`${API_BASE}/api/status`);
  if (!res.ok) throw new Error('Failed to fetch system status');
  return res.json();
}

export async function uploadResume(file: File): Promise<ExtractedResume> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/resume/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to upload resume file.');
  }
  return res.json();
}

export async function analyzeJobDescription(params: {
  resume_id: string;
  job_description: string;
  company_name?: string;
  job_title?: string;
}): Promise<{
  jd_analysis: JobDescriptionAnalysis;
  skills_verification: CandidateSkillVerificationItem[];
  resume_id: string;
}> {
  const res = await fetch(`${API_BASE}/api/jd/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to analyze job description.');
  }
  return res.json();
}

export async function optimizeResume(params: {
  resume_id: string;
  company_name?: string;
  job_title?: string;
  raw_job_description: string;
  verified_skills: CandidateSkillVerificationItem[];
  custom_skills?: CandidateSkillVerificationItem[];
  project_notes?: Record<string, string>;
  optimization_mode?: 'aggressive' | 'enhancement_only';
  custom_instructions?: string;
}): Promise<OptimizedResume> {
  const res = await fetch(`${API_BASE}/api/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to optimize resume.');
  }
  return res.json();
}

export async function compileLatex(params: {
  resume_id: string;
  latex_code: string;
}): Promise<{
  success: boolean;
  pdf_url?: string;
  tex_url?: string;
  validation?: any;
  error?: string;
}> {
  const res = await fetch(`${API_BASE}/api/compile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

export function getPdfDownloadUrl(resume_id: string): string {
  return `${API_BASE}/api/download/pdf/${resume_id}`;
}

export function getPdfViewUrl(resume_id: string): string {
  return `${API_BASE}/api/view/pdf/${resume_id}`;
}

export interface PdfPreviewLink {
  uri: string;
  left_pct: number;
  top_pct: number;
  width_pct: number;
  height_pct: number;
}

export interface PdfPreviewPage {
  page_number: number;
  width: number;
  height: number;
  image_data_url: string;
  links: PdfPreviewLink[];
}

export async function fetchPdfPreviewPages(resume_id: string, ts?: number): Promise<PdfPreviewPage[]> {
  const q = ts ? `?t=${ts}` : '';
  const res = await fetch(`${API_BASE}/api/preview/pages/${resume_id}${q}`);
  if (!res.ok) throw new Error('Failed to load interactive PDF preview');
  const data = await res.json();
  return data.pages || [];
}

export function getTexDownloadUrl(resume_id: string): string {
  return `${API_BASE}/api/download/tex/${resume_id}`;
}

export function getDocxDownloadUrl(resume_id: string): string {
  return `${API_BASE}/api/download/docx/${resume_id}`;
}

export async function switchTemplate(params: {
  resume_id: string;
  template_name: string;
}): Promise<{
  success: boolean;
  template_name: string;
  latex_code: string;
  pdf_url: string;
  error?: string;
}> {
  const res = await fetch(`${API_BASE}/api/template/switch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to switch template.');
  }
  return res.json();
}

export async function updateExtractedContact(params: {
  resume_id: string;
  contact_info: any;
}): Promise<{
  success: boolean;
  contact_info: any;
}> {
  const res = await fetch(`${API_BASE}/api/resume/contact/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to save contact information.');
  }
  return res.json();
}

export async function updateContactInfo(params: {
  resume_id: string;
  contact_info: any;
  template_name?: string;
}): Promise<{
  success: boolean;
  contact_info: any;
  latex_code: string;
  pdf_url: string;
  error?: string;
}> {
  const res = await fetch(`${API_BASE}/api/contact/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to update contact info.');
  }
  return res.json();
}

export async function uploadPhoto(resumeId: string, file: File): Promise<{
  success: boolean;
  photo_url?: string;
  template_name?: string;
  latex_code?: string;
  pdf_url?: string;
  error?: string;
}> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/photo/upload/${resumeId}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to upload photo.');
  }
  return res.json();
}

export function getPhotoUrl(resume_id: string): string {
  return `${API_BASE}/api/photo/${resume_id}`;
}

export async function fetchHistory(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/history`);
  if (!res.ok) throw new Error('Failed to fetch history');
  return res.json();
}

export async function deleteHistory(resume_id: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/history/${resume_id}`, {
    method: 'DELETE',
  });
  return res.json();
}

