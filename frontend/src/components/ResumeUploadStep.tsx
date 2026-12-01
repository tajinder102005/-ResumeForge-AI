import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  User,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Code2,
  Globe,
  X,
} from 'lucide-react';
import { ExtractedResume, ContactInfo } from '../types';
import { uploadResume, updateExtractedContact } from '../services/api';

interface ResumeUploadStepProps {
  resume: ExtractedResume | null;
  onUploadSuccess: (resume: ExtractedResume) => void;
  onUpdateContact?: (contactInfo: ContactInfo) => void;
  onProceed: () => void;
}

export const ResumeUploadStep: React.FC<ResumeUploadStepProps> = ({
  resume,
  onUploadSuccess,
  onUpdateContact,
  onProceed,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [contactForm, setContactForm] = useState<ContactInfo>({
    name: resume?.contact_info?.name || '',
    email: resume?.contact_info?.email || '',
    phone: resume?.contact_info?.phone || '',
    location: resume?.contact_info?.location || '',
    linkedin: resume?.contact_info?.linkedin || '',
    github: resume?.contact_info?.github || '',
    leetcode: resume?.contact_info?.leetcode || '',
    portfolio: resume?.contact_info?.portfolio || resume?.contact_info?.website || '',
    website: resume?.contact_info?.website || resume?.contact_info?.portfolio || '',
  });

  useEffect(() => {
    if (resume?.contact_info) {
      setContactForm({
        name: resume.contact_info.name || '',
        email: resume.contact_info.email || '',
        phone: resume.contact_info.phone || '',
        location: resume.contact_info.location || '',
        linkedin: resume.contact_info.linkedin || '',
        github: resume.contact_info.github || '',
        leetcode: resume.contact_info.leetcode || '',
        portfolio: resume.contact_info.portfolio || resume.contact_info.website || '',
        website: resume.contact_info.website || resume.contact_info.portfolio || '',
      });
    }
  }, [resume?.resume_id]);

  const handleSaveAndProceed = async () => {
    if (!resume) return;
    if (!contactForm.name.trim()) {
      setError('Please enter your Full Name before continuing.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const cleaned: ContactInfo = {
        name: contactForm.name.trim(),
        email: (contactForm.email || '').trim(),
        phone: (contactForm.phone || '').trim(),
        location: (contactForm.location || '').trim(),
        linkedin: (contactForm.linkedin || '').trim(),
        github: (contactForm.github || '').trim(),
        leetcode: (contactForm.leetcode || '').trim(),
        portfolio: (contactForm.portfolio || '').trim(),
        website: (contactForm.portfolio || '').trim(),
      };
      const res = await updateExtractedContact({
        resume_id: resume.resume_id,
        contact_info: cleaned,
      });
      if (res.success) {
        onUpdateContact?.(res.contact_info);
      }
      onProceed();
    } catch (err: any) {
      setError(err.message || 'Failed to save your contact details.');
    } finally {
      setSaving(false);
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const data = await uploadResume(file);
      onUploadSuccess(data);
    } catch (err: any) {
      setError(err.message || 'Error uploading resume.');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Upload Your Existing Resume
        </h1>
        <p className="mt-3 text-base text-slate-400 max-w-2xl mx-auto">
          ResumeForge AI treats your resume as a rich source of verified background information.
          Upload your PDF or DOCX file to extract your experience, skills, and projects.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Zone */}
      {!resume || loading ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ${
            dragOver
              ? 'border-brand-400 bg-brand-500/10 scale-[1.01]'
              : 'border-slate-700/80 bg-slate-900/60 hover:border-slate-600 hover:bg-slate-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
            }}
          />

          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-brand-400 shadow-lg">
            {loading ? (
              <RefreshCw className="w-8 h-8 animate-spin text-brand-400" />
            ) : (
              <Upload className="w-8 h-8" />
            )}
          </div>

          <h3 className="text-lg font-semibold text-white">
            {loading ? 'Analyzing and Extracting Document...' : 'Drag and drop your resume here'}
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Supports PDF, DOCX, and TXT (PyMuPDF & python-docx powered parsing)
          </p>

          <button
            type="button"
            disabled={loading}
            className="mt-6 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium shadow-md shadow-brand-500/20 transition-all inline-flex items-center space-x-2"
          >
            <FileText className="w-4 h-4" />
            <span>Select File from Computer</span>
          </button>
        </div>
      ) : (
        /* Parsed Resume Confirmation Card */
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
          <div className="flex items-start justify-between border-b border-slate-800 pb-5">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <span>{resume.filename}</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Parsed Successfully
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Resume ID: {resume.resume_id}</p>
              </div>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-slate-400 hover:text-slate-200 border border-slate-700 hover:border-slate-600 px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace File</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFile(e.target.files[0]);
                }
              }}
            />
          </div>

          {/* Editable Candidate Details & Profile Links */}
          <div className="my-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-white">Your Details & Profile Links</h4>
                <p className="text-xs text-slate-400">
                  Auto-filled from your uploaded file (<span className="text-slate-200 font-medium">{resume.filename}</span>). Other users only see what is in their own resume, or you can clear all fields below.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setContactForm({
                    name: '',
                    email: '',
                    phone: '',
                    location: '',
                    linkedin: '',
                    github: '',
                    leetcode: '',
                    portfolio: '',
                    website: '',
                  })
                }
                className="self-start sm:self-auto text-xs text-rose-300 hover:text-rose-200 border border-rose-500/30 hover:border-rose-500/50 bg-rose-500/10 px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear All (Start Blank)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-brand-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="email"
                    value={contactForm.email || ''}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-brand-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={contactForm.phone || ''}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Location</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-brand-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={contactForm.location || ''}
                    onChange={(e) => setContactForm({ ...contactForm, location: e.target.value })}
                    placeholder="City, State, Country"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              {(
                [
                  {
                    key: 'linkedin' as const,
                    label: 'LinkedIn URL (Optional)',
                    placeholder: 'https://linkedin.com/in/your-username',
                    icon: <Linkedin className="w-4 h-4 text-blue-400 absolute left-3 top-2.5 pointer-events-none" />,
                  },
                  {
                    key: 'github' as const,
                    label: 'GitHub URL (Optional)',
                    placeholder: 'https://github.com/your-username',
                    icon: <Github className="w-4 h-4 text-purple-400 absolute left-3 top-2.5 pointer-events-none" />,
                  },
                  {
                    key: 'leetcode' as const,
                    label: 'Coding Profile URL (Optional)',
                    placeholder: 'https://leetcode.com/u/your-username',
                    icon: <Code2 className="w-4 h-4 text-amber-400 absolute left-3 top-2.5 pointer-events-none" />,
                  },
                  {
                    key: 'portfolio' as const,
                    label: 'Portfolio Website URL (Optional)',
                    placeholder: 'https://yourportfolio.com',
                    icon: <Globe className="w-4 h-4 text-teal-400 absolute left-3 top-2.5 pointer-events-none" />,
                  },
                ]
              ).map((field) => (
                <div key={field.key}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-semibold">{field.label}</label>
                    {contactForm[field.key] && (
                      <button
                        type="button"
                        onClick={() => setContactForm({ ...contactForm, [field.key]: '' })}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    {field.icon}
                    <input
                      type="text"
                      value={contactForm[field.key] || ''}
                      onChange={(e) => setContactForm({ ...contactForm, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                    />
                    {contactForm[field.key] && (
                      <button
                        type="button"
                        onClick={() => setContactForm({ ...contactForm, [field.key]: '' })}
                        title={`Clear ${field.label}`}
                        className="absolute right-2.5 top-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-slate-950/40 border border-slate-800/50 rounded-xl text-center text-xs mb-6">
            <div>
              <span className="block text-xl font-bold text-brand-400">{resume.skills.length}</span>
              <span className="text-slate-400">Extracted Skills</span>
            </div>
            <div>
              <span className="block text-xl font-bold text-indigo-400">{resume.experience.length}</span>
              <span className="text-slate-400">Work Roles</span>
            </div>
            <div>
              <span className="block text-xl font-bold text-emerald-400">{resume.projects.length}</span>
              <span className="text-slate-400">Projects Detected</span>
            </div>
          </div>

          {/* Action button */}
          <div className="flex justify-end">
            <button
              onClick={handleSaveAndProceed}
              disabled={saving}
              className="cursor-pointer px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold shadow-lg shadow-brand-500/20 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving Details...</span>
                </>
              ) : (
                <>
                  <span>Confirm Details & Target Job</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

