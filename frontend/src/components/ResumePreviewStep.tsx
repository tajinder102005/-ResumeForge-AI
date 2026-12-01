import React, { useState, useEffect } from 'react';
import {
  Download,
  Copy,
  Check,
  FileCode,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Cpu,
  Layers,
  Lightbulb,
  ExternalLink,
  RotateCcw,
  Wand2,
  RefreshCw,
  Sliders,
  CheckSquare,
  Briefcase,
  Eye,
  Mail,
  Phone,
  Linkedin,
  Github,
  Code2,
  Play,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Palette,
  Camera,
  Image as ImageIcon,
  User,
  Globe,
  Edit3,
  X,
} from 'lucide-react';
import { OptimizedResume } from '../types';
import {
  getPdfDownloadUrl,
  getPdfViewUrl,
  getTexDownloadUrl,
  getDocxDownloadUrl,
  compileLatex,
  switchTemplate,
  uploadPhoto,
  updateContactInfo,
  fetchPdfPreviewPages,
  PdfPreviewPage,
} from '../services/api';

interface ResumePreviewStepProps {
  optimized: OptimizedResume;
  onReset: () => void;
  onFullReset?: () => void;
  onRegenerateWithInstructions: (instructions: string) => Promise<void>;
  onNavigateToStep: (step: 'job' | 'verification' | 'projects') => void;
  onUpdateOptimized?: (updated: OptimizedResume) => void;
  isRegenerating: boolean;
}

const QUICK_SUGGESTIONS = [
  '⚡ Emphasize C# and SQL distributed systems performance',
  '🎯 Keep strictly to 1 page with 3 bullets per project',
  '📝 Shorten Professional Summary to 2 high-impact sentences',
  '💼 Highlight microservices architecture, REST APIs, and Kafka',
  '🔧 Emphasize hands-on Docker, Kubernetes, and CI/CD pipelines',
  '🔗 Update LinkedIn, GitHub, and LeetCode in contact line',
];

export const ResumePreviewStep: React.FC<ResumePreviewStepProps> = ({
  optimized,
  onReset,
  onFullReset,
  onRegenerateWithInstructions,
  onNavigateToStep,
  onUpdateOptimized,
  isRegenerating,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'latex' | 'overview' | 'enhancements'>('preview');
  const [copied, setCopied] = useState(false);
  const [customInstructions, setCustomInstructions] = useState('');
  
  // LaTeX Editor & Compilation States
  const [editableLatex, setEditableLatex] = useState(optimized.latex_code);
  const [isCompilingLatex, setIsCompilingLatex] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [compileSuccess, setCompileSuccess] = useState<string | null>(null);
  const [pdfTimestamp, setPdfTimestamp] = useState<number>(Date.now());
  const [previewMode, setPreviewMode] = useState<'interactive' | 'native'>('interactive');
  const [previewPages, setPreviewPages] = useState<PdfPreviewPage[]>([]);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(true);

  useEffect(() => {
    setEditableLatex(optimized.latex_code);
    setPdfTimestamp(Date.now());
  }, [optimized.latex_code, optimized.resume_id]);

  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);
    fetchPdfPreviewPages(optimized.resume_id, pdfTimestamp)
      .then((pages) => {
        if (!cancelled) {
          setPreviewPages(pages);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewPages([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [optimized.resume_id, pdfTimestamp]);

  const ats = optimized.ats_report;
  const contact = optimized.contact_info;

  const linkedinUrl = contact?.linkedin || '';
  const githubUrl = contact?.github || '';
  const leetcodeUrl = contact?.leetcode || '';
  const rawPortfolio = contact?.portfolio || contact?.website || '';
  const portfolioUrl =
    rawPortfolio &&
    !['socket.io', 'express', 'react', 'spring', 'kafka'].some((bad) =>
      rawPortfolio.toLowerCase().includes(bad)
    )
      ? rawPortfolio
      : '';

  const handleCopyLatex = () => {
    navigator.clipboard.writeText(editableLatex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [selectedTemplate, setSelectedTemplate] = useState<string>('modern');
  const [isSwitchingTemplate, setIsSwitchingTemplate] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Direct Contact & Profile Links Editing State
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: contact?.name || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    location: contact?.location || '',
    linkedin: linkedinUrl,
    github: githubUrl,
    leetcode: leetcodeUrl,
    portfolio: portfolioUrl,
  });

  const handleSaveContact = async () => {
    setIsSavingContact(true);
    setCompileError(null);
    setCompileSuccess(null);
    try {
      const updatedContact = {
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        phone: contactForm.phone.trim(),
        location: contactForm.location.trim(),
        linkedin: contactForm.linkedin.trim(),
        github: contactForm.github.trim(),
        leetcode: contactForm.leetcode.trim(),
        portfolio: contactForm.portfolio.trim(),
        website: contactForm.portfolio.trim(),
      };

      const res = await updateContactInfo({
        resume_id: optimized.resume_id,
        contact_info: updatedContact,
        template_name: selectedTemplate,
      });

      if (res.success) {
        const nextOptimized = {
          ...optimized,
          contact_info: res.contact_info,
          latex_code: res.latex_code,
        };
        onUpdateOptimized?.(nextOptimized);
        setEditableLatex(res.latex_code);
        setPdfTimestamp(Date.now());
        setCompileSuccess('Contact & profile links updated and recompiled successfully!');
        setIsEditingContact(false);
      } else {
        setCompileError(res.error || 'Failed to update contact links.');
      }
    } catch (err: any) {
      setCompileError(err.message || 'Error updating contact links.');
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleTemplateSwitch = async (tpl: string) => {
    if (tpl === selectedTemplate || isSwitchingTemplate) return;
    const prevTemplate = selectedTemplate;
    // Optimistic UI update: instantly highlight clicked button
    setSelectedTemplate(tpl);
    setIsSwitchingTemplate(true);
    setCompileError(null);
    setCompileSuccess(null);
    try {
      const res = await switchTemplate({
        resume_id: optimized.resume_id,
        template_name: tpl,
      });
      if (res.success) {
        setEditableLatex(res.latex_code);
        onUpdateOptimized?.({ ...optimized, latex_code: res.latex_code });
        setPdfTimestamp(Date.now());
        setCompileSuccess(`Switched to ${tpl.toUpperCase().replace('_', ' ')} layout!`);
        setActiveTab('preview');
      } else {
        setSelectedTemplate(prevTemplate);
        setCompileError(res.error || 'Failed to switch template.');
      }
    } catch (err: any) {
      setSelectedTemplate(prevTemplate);
      setCompileError(err.message || 'Error switching template.');
    } finally {
      setIsSwitchingTemplate(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    setCompileError(null);
    setCompileSuccess(null);
    try {
      const res = await uploadPhoto(optimized.resume_id, file);
      if (res.success && res.latex_code) {
        setSelectedTemplate('sidebar_photo');
        setEditableLatex(res.latex_code);
        optimized.latex_code = res.latex_code;
        setPdfTimestamp(Date.now());
        setCompileSuccess('Photo uploaded successfully! Recompiled with Executive Sidebar theme.');
        setActiveTab('preview');
      } else {
        setCompileError(res.error || 'Failed to upload photo.');
      }
    } catch (err: any) {
      setCompileError(err.message || 'Error uploading photo.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyRefinement = () => {
    if (!customInstructions.trim()) return;
    onRegenerateWithInstructions(customInstructions.trim());
  };

  const handleRecompileLatex = async () => {
    if (!editableLatex.trim()) return;
    setIsCompilingLatex(true);
    setCompileError(null);
    setCompileSuccess(null);

    try {
      const res = await compileLatex({
        resume_id: optimized.resume_id,
        latex_code: editableLatex,
      });

      if (res.success) {
        optimized.latex_code = editableLatex;
        setPdfTimestamp(Date.now());
        setCompileSuccess('LaTeX recompiled successfully! Live PDF document has been updated.');
        // Switch to preview tab so user instantly sees the newly compiled result
        setActiveTab('preview');
      } else {
        setCompileError(res.error || 'Compilation failed. Please inspect LaTeX code syntax.');
      }
    } catch (err: any) {
      setCompileError(err.message || 'Failed to connect to compilation service.');
    } finally {
      setIsCompilingLatex(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 70) return 'text-brand-400 border-brand-500/30 bg-brand-500/10';
    if (score >= 50) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-slate-900/90 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-white tracking-tight">
              Optimized ATS Resume
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              1-Page Compliant
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Targeting: <strong className="text-slate-200">{optimized.job_title}</strong> at{' '}
            <strong className="text-slate-200">{optimized.company_name}</strong>
          </p>

          {/* Active Contact Links Banner */}
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
            {contact.email && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700/60">
                <Mail className="w-3 h-3 text-brand-400" />
                <span>{contact.email}</span>
              </span>
            )}
            {contact.phone && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700/60">
                <Phone className="w-3 h-3 text-brand-400" />
                <span>{contact.phone}</span>
              </span>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-blue-950/40 text-blue-300 border border-blue-800/50 hover:bg-blue-900/40 transition-colors"
              >
                <Linkedin className="w-3 h-3 text-blue-400" />
                <span>LinkedIn</span>
              </a>
            )}
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-slate-800 text-purple-300 border border-purple-800/50 hover:bg-slate-700 transition-colors"
              >
                <Github className="w-3 h-3 text-purple-400" />
                <span>GitHub</span>
              </a>
            )}
            {leetcodeUrl && (
              <a
                href={leetcodeUrl.startsWith('http') ? leetcodeUrl : `https://${leetcodeUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-amber-950/40 text-amber-300 border border-amber-800/50 hover:bg-amber-900/40 transition-colors"
              >
                <Code2 className="w-3 h-3 text-amber-400" />
                <span>Coding Profile</span>
              </a>
            )}
            {portfolioUrl && (
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-teal-950/40 text-teal-300 border border-teal-800/50 hover:bg-teal-900/40 transition-colors font-medium cursor-pointer"
              >
                <Globe className="w-3 h-3 text-teal-400" />
                <span>Portfolio Website</span>
              </a>
            )}

            <button
              onClick={() => {
                setContactForm({
                  name: contact?.name || '',
                  email: contact?.email || '',
                  phone: contact?.phone || '',
                  location: contact?.location || '',
                  linkedin: linkedinUrl,
                  github: githubUrl,
                  leetcode: leetcodeUrl,
                  portfolio: portfolioUrl,
                });
                setIsEditingContact(true);
              }}
              className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-md bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/50 text-xs font-bold transition-all shadow-sm hover:scale-[1.03] active:scale-[0.97]"
              title="Change LinkedIn, Portfolio, GitHub, LeetCode, or contact details"
            >
              <Edit3 className="w-3 h-3 text-indigo-300" />
              <span>Edit Links & Info</span>
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={getPdfDownloadUrl(optimized.resume_id)}
            download
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs shadow-lg shadow-brand-500/20 transition-all flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </a>

          <a
            href={getDocxDownloadUrl(optimized.resume_id)}
            download
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center space-x-2"
          >
            <FileText className="w-4 h-4" />
            <span>Download .DOCX</span>
          </a>

          <a
            href={getTexDownloadUrl(optimized.resume_id)}
            download
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-all flex items-center space-x-2"
          >
            <FileCode className="w-4 h-4 text-brand-400" />
            <span>Download .TEX</span>
          </a>

          <button
            onClick={onReset}
            className="px-3 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition-colors flex items-center space-x-1.5"
            title="Keep current resume, target a different job description"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Role</span>
          </button>

          {onFullReset && (
            <button
              onClick={onFullReset}
              className="px-3 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-rose-300 hover:bg-rose-950/30 text-xs transition-colors flex items-center space-x-1.5"
              title="Upload a completely new resume file from Stage 1"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
              <span>Upload New Resume</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive AI Refinement & Custom Alterations Card */}
      <div className="mb-6 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-brand-950/20 to-slate-900 border border-brand-500/30 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-500/20 border border-brand-500/40 flex items-center justify-center text-brand-300">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                <span>Refine, Alter, or Add Changes</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                  Interactive AI Iteration
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Provide instructions to re-optimize with the AI, or directly edit LaTeX markup in the LaTeX Editor tab.
              </p>
            </div>
          </div>

          {/* Quick jump to edit steps */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onNavigateToStep('verification')}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center space-x-1 transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 text-brand-400" />
              <span>Edit Skills</span>
            </button>
            <button
              onClick={() => onNavigateToStep('projects')}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center space-x-1 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span>Edit Projects</span>
            </button>
          </div>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="mb-3">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
            Quick Refinement Prompts:
          </span>
          <div className="flex flex-wrap gap-2">
            {QUICK_SUGGESTIONS.map((sug, sIdx) => (
              <button
                key={sIdx}
                type="button"
                onClick={() => setCustomInstructions(sug.replace(/^[^\w]+/, ''))}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition-all text-left"
              >
                {sug}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Instructions Input & Action */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Type instructions here... (e.g. 'Shorten summary to 2 lines', 'Add microservices latency metrics', 'Focus on C# and SQL')"
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && customInstructions.trim()) {
                handleApplyRefinement();
              }
            }}
            className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />

          <button
            onClick={handleApplyRefinement}
            disabled={isRegenerating || !customInstructions.trim()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center space-x-2"
          >
            {isRegenerating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Regenerating with Groq 120B...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Regenerate Resume with AI</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Template Theme Switcher & Headshot Upload Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="flex items-center space-x-2.5">
          <Palette className="w-4 h-4 text-brand-400" />
          <div>
            <span className="text-xs font-bold text-white block">Visual Themes & Formatting:</span>
            <span className="text-[11px] text-slate-400">High-contrast, colorful ATS layouts & 2-column headshot</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Modern Minimalist */}
          <button
            onClick={() => handleTemplateSwitch('modern')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'modern'
                ? 'bg-slate-700 text-white shadow-md ring-2 ring-slate-400'
                : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700/60'
            }`}
          >
            {isSwitchingTemplate && selectedTemplate === 'modern' ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-brand-400" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block shadow-sm" />
            )}
            <span>Minimalist</span>
          </button>

          {/* Golden & Onyx Luxury */}
          <button
            onClick={() => handleTemplateSwitch('gold')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'gold' || selectedTemplate === 'golden'
                ? 'bg-amber-950/80 text-amber-200 shadow-md ring-2 ring-amber-500 border border-amber-500/50'
                : 'bg-slate-800/80 text-amber-300/80 hover:text-amber-200 hover:bg-amber-950/40 border border-amber-900/40'
            }`}
          >
            {isSwitchingTemplate && (selectedTemplate === 'gold' || selectedTemplate === 'golden') ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-amber-400" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-sm shadow-amber-400/50" />
            )}
            <span>Golden & Onyx</span>
          </button>

          {/* Navy Blue Banner (Rohan Malhotra Style) */}
          <button
            onClick={() => handleTemplateSwitch('navy')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'navy' || selectedTemplate === 'navy_blue'
                ? 'bg-blue-950/90 text-blue-200 shadow-md ring-2 ring-blue-500 border border-blue-500/50'
                : 'bg-slate-800/80 text-blue-300/80 hover:text-blue-200 hover:bg-blue-950/40 border border-blue-900/40'
            }`}
          >
            {isSwitchingTemplate && (selectedTemplate === 'navy' || selectedTemplate === 'navy_blue') ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-blue-400" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block shadow-sm shadow-blue-500/50" />
            )}
            <span>Navy Banner</span>
          </button>

          {/* Emerald Modern */}
          <button
            onClick={() => handleTemplateSwitch('emerald')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'emerald'
                ? 'bg-emerald-950/90 text-emerald-200 shadow-md ring-2 ring-emerald-500 border border-emerald-500/50'
                : 'bg-slate-800/80 text-emerald-300/80 hover:text-emerald-200 hover:bg-emerald-950/40 border border-emerald-900/40'
            }`}
          >
            {isSwitchingTemplate && selectedTemplate === 'emerald' ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-emerald-400" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-sm shadow-emerald-400/50" />
            )}
            <span>Emerald Modern</span>
          </button>

          {/* Classic Ivy */}
          <button
            onClick={() => handleTemplateSwitch('classic')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'classic'
                ? 'bg-stone-700 text-white shadow-md ring-2 ring-stone-400'
                : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700/60'
            }`}
          >
            {isSwitchingTemplate && selectedTemplate === 'classic' ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-stone-300" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-stone-300 inline-block" />
            )}
            <span>Classic Ivy</span>
          </button>

          {/* Executive Emerald + Square Photo Theme */}
          <button
            onClick={() => handleTemplateSwitch('sidebar_photo')}
            disabled={isSwitchingTemplate}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] ${
              selectedTemplate === 'sidebar_photo' || selectedTemplate === 'sidebar' || selectedTemplate === 'photo'
                ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-400'
                : 'bg-slate-800/80 text-emerald-300 hover:text-white hover:bg-emerald-950/60 border border-emerald-800/50'
            }`}
          >
            {isSwitchingTemplate && (selectedTemplate === 'sidebar_photo' || selectedTemplate === 'sidebar' || selectedTemplate === 'photo') ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-emerald-300" />
            )}
            <span>Executive Emerald + Photo</span>
          </button>

          {/* Upload Headshot Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handlePhotoUpload}
            accept="image/png, image/jpeg, image/jpg"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-md shadow-purple-500/20 flex items-center space-x-1.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
            title="Upload headshot to embed directly in the resume"
          >
            {isUploadingPhoto ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Camera className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status Feedback Banners */}
      {compileError && (
        <div className="mb-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="block font-semibold">Compiler / Template Message:</strong>
            <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-rose-200">{compileError}</pre>
          </div>
        </div>
      )}

      {compileSuccess && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{compileSuccess}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3 mb-6">
        <button
          onClick={() => setActiveTab('preview')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 ${
            activeTab === 'preview'
              ? 'bg-brand-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Document (PDF Preview)</span>
        </button>

        <button
          onClick={() => setActiveTab('latex')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 ${
            activeTab === 'latex'
              ? 'bg-brand-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Editable LaTeX & Compiler</span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 ${
            activeTab === 'overview'
              ? 'bg-brand-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>ATS Intelligence Report</span>
        </button>

        <button
          onClick={() => setActiveTab('enhancements')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 ${
            activeTab === 'enhancements'
              ? 'bg-brand-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          <span>
            Mode 2: Recommended Enhancements ({optimized.recommended_project_enhancements.length})
          </span>
        </button>
      </div>

      {/* TAB 0: LIVE DOCUMENT PDF PREVIEW */}
      {activeTab === 'preview' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
            <div className="flex items-center space-x-2">
              <Eye className="w-4 h-4 text-brand-400" />
              <span className="text-xs font-bold text-white">
                Live Document Preview (Rendered 1-Page ATS PDF)
              </span>
              <span className="text-[11px] text-slate-400">
                — Inspect layout, line heights, and exact formatting.
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setActiveTab('latex')}
                className="px-3 py-1.5 rounded-lg bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 text-xs border border-indigo-700/50 flex items-center space-x-1.5 transition-colors"
              >
                <FileCode className="w-3.5 h-3.5 text-indigo-400" />
                <span>Edit LaTeX Source</span>
              </button>
              <a
                href={getPdfViewUrl(optimized.resume_id) + `?t=${pdfTimestamp}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700 flex items-center space-x-1.5 transition-colors"
              >
                <ExternalLink className="w-3 h-3 text-brand-400" />
                <span>Open in Full Tab</span>
              </a>
              <a
                href={getPdfDownloadUrl(optimized.resume_id)}
                download
                className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center space-x-1.5 transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>Download PDF</span>
              </a>
            </div>
          </div>

          {/* Guaranteed New-Tab Quick Links Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-gradient-to-r from-slate-900 via-teal-950/25 to-slate-900 border border-teal-500/40 text-xs shadow-xl">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 border border-teal-500/30 flex items-center justify-center flex-shrink-0">
                <Globe className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <span className="font-bold text-white block">Verified Links (Guaranteed New Tab ↗):</span>
                <span className="text-[11px] text-slate-400">
                  Click any button below to open your Portfolio & social profiles directly in a new tab without leaving Stage 6.
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {portfolioUrl && (
                <a
                  href={portfolioUrl.startsWith('http') ? portfolioUrl : `https://${portfolioUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all shadow-sm hover:scale-[1.02]"
                >
                  <Globe className="w-3.5 h-3.5 text-teal-300" />
                  <span>Portfolio ↗</span>
                </a>
              )}
              {linkedinUrl && (
                <a
                  href={linkedinUrl.startsWith('http') ? linkedinUrl : `https://${linkedinUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-xs font-bold transition-all shadow-sm hover:scale-[1.02]"
                >
                  <Linkedin className="w-3.5 h-3.5 text-blue-300" />
                  <span>LinkedIn ↗</span>
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold transition-all shadow-sm hover:scale-[1.02]"
                >
                  <Github className="w-3.5 h-3.5 text-purple-300" />
                  <span>GitHub ↗</span>
                </a>
              )}
              {leetcodeUrl && (
                <a
                  href={leetcodeUrl.startsWith('http') ? leetcodeUrl : `https://${leetcodeUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all shadow-sm hover:scale-[1.02]"
                >
                  <Code2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>Coding Profile ↗</span>
                </a>
              )}
              <a
                href={getPdfViewUrl(optimized.resume_id) + `?t=${pdfTimestamp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-brand-400" />
                <span>Full Tab PDF ↗</span>
              </a>

              <button
                onClick={() => {
                  setContactForm({
                    name: contact?.name || '',
                    email: contact?.email || '',
                    phone: contact?.phone || '',
                    location: contact?.location || '',
                    linkedin: linkedinUrl,
                    github: githubUrl,
                    leetcode: leetcodeUrl,
                    portfolio: portfolioUrl,
                  });
                  setIsEditingContact(true);
                }}
                className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-500/20 hover:scale-[1.03] active:scale-[0.97]"
                title="Add, update, or remove LinkedIn, Portfolio, GitHub, or LeetCode URLs"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Add / Edit / Remove Links</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'interactive' ? 'native' : 'interactive')}
                className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all"
                title="Toggle between clickable link preview and browser PDF viewer"
              >
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span>{previewMode === 'interactive' ? 'Native PDF Viewer' : 'Clickable Preview'}</span>
              </button>
            </div>
          </div>

          <div className="relative w-full bg-slate-950 p-3 sm:p-6 rounded-2xl border border-slate-800 shadow-2xl flex flex-col items-center">
            {isSwitchingTemplate && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center space-y-3 z-20">
                <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                <span className="text-sm font-bold text-white">Switching to {selectedTemplate.toUpperCase().replace('_', ' ')} Layout...</span>
                <span className="text-xs text-slate-400">Compiling 1-page ATS layout</span>
              </div>
            )}

            {previewMode === 'interactive' && previewPages.length > 0 ? (
              <div className="w-full flex flex-col items-center space-y-4">
                {previewPages.map((pg) => (
                  <div
                    key={pg.page_number}
                    className="relative w-full max-w-[820px] bg-white rounded-lg shadow-2xl overflow-hidden border border-slate-700"
                    style={{ aspectRatio: `${pg.width} / ${pg.height}` }}
                  >
                    <img
                      src={pg.image_data_url}
                      alt={`Resume Page ${pg.page_number}`}
                      className="w-full h-full object-contain block select-none"
                    />
                    {pg.links.map((lnk, idx) => (
                      <a
                        key={`${pg.page_number}-${idx}-${lnk.uri}`}
                        href={lnk.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open ${lnk.uri} in new tab ↗`}
                        style={{
                          left: `${lnk.left_pct}%`,
                          top: `${lnk.top_pct}%`,
                          width: `${lnk.width_pct}%`,
                          height: `${lnk.height_pct}%`,
                        }}
                        className="absolute z-10 cursor-pointer rounded hover:bg-blue-500/15 hover:ring-2 hover:ring-blue-500/60 transition-all"
                      />
                    ))}
                  </div>
                ))}
                {loadingPreview && (
                  <span className="text-xs text-slate-400">Refreshing preview...</span>
                )}
              </div>
            ) : (
              <iframe
                key={pdfTimestamp}
                src={getPdfViewUrl(optimized.resume_id) + `?t=${pdfTimestamp}`}
                className="w-full h-[950px] rounded-xl border border-slate-800 bg-white"
                title="Resume PDF Visual Preview"
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 1: EDITABLE LATEX SOURCE CODE & ON-THE-FLY COMPILER */}
      {activeTab === 'latex' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div>
              <h3 className="text-xs font-bold text-white flex items-center space-x-2">
                <FileCode className="w-4 h-4 text-brand-400" />
                <span>Interactive LaTeX Editor & Real-Time Compiler</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Edit the LaTeX code directly below and click "Compile LaTeX & Update Resume" to see the newly compiled PDF instantly.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopyLatex}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center space-x-1.5 transition-colors border border-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy LaTeX</span>
                  </>
                )}
              </button>

              <button
                onClick={handleRecompileLatex}
                disabled={isCompilingLatex}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center space-x-2 transition-all"
              >
                {isCompilingLatex ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Compiling with Tectonic LaTeX...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Compile LaTeX & Update Resume</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Compilation Feedback Banners */}
          {compileError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Compilation Error:</strong>
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-rose-200">{compileError}</pre>
              </div>
            </div>
          )}

          {compileSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{compileSuccess}</span>
            </div>
          )}

          <div className="relative rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl">
            <div className="bg-slate-900/90 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono">resume.tex</span>
              <span>UTF-8 | Tectonic LaTeX Engine</span>
            </div>
            <textarea
              value={editableLatex}
              onChange={(e) => setEditableLatex(e.target.value)}
              className="w-full h-[650px] p-5 bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed focus:outline-none resize-y selection:bg-brand-900/50"
              spellCheck={false}
            />
          </div>
        </div>
      )}

      {/* TAB 2: OVERVIEW & ATS INTELLIGENCE */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* ATS Scorecard Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`p-6 rounded-2xl border text-center ${getScoreColor(ats.overall_score)}`}>
              <span className="block text-4xl font-black">{ats.overall_score}%</span>
              <span className="text-xs font-bold uppercase tracking-wider mt-1 block">
                Overall Job Alignment
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <span className="block text-3xl font-extrabold text-white">
                {ats.required_keyword_coverage}%
              </span>
              <span className="text-xs text-slate-400 mt-1 block">Required Keyword Coverage</span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <span className="block text-3xl font-extrabold text-amber-400">
                {ats.preferred_keyword_coverage}%
              </span>
              <span className="text-xs text-slate-400 mt-1 block">Preferred Tech Coverage</span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <span className="block text-3xl font-extrabold text-emerald-400">
                {ats.ats_formatting_quality}%
              </span>
              <span className="text-xs text-slate-400 mt-1 block">ATS Parse Quality</span>
            </div>
          </div>

          {/* Recruiter Evaluation & Concerns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Potential Recruiter Concerns</span>
              </h3>
              {ats.potential_recruiter_concerns.length > 0 ? (
                <ul className="space-y-2 text-xs text-slate-300">
                  {ats.potential_recruiter_concerns.map((c, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 italic">No major recruiter concerns flagged.</p>
              )}
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2 mb-3">
                <Sparkles className="w-4 h-4 text-brand-400" />
                <span>Recommended Improvements</span>
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {ats.recommended_improvements.map((rec, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-brand-400 font-bold">→</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Rebuilt Resume Content Preview */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Professional Summary */}
            <div className="border-b border-slate-800 pb-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-400 mb-2">
                Tailored Professional Summary
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed font-sans">{optimized.summary}</p>
            </div>

            {/* Rebuilt Technical Skills */}
            <div className="border-b border-slate-800 pb-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-400 mb-3">
                Rebuilt Job-Specific Technical Skills
              </h3>
              <div className="space-y-2.5 text-xs">
                {Object.entries(optimized.rebuilt_skills).map(([category, skills]) => (
                  <div key={category} className="flex flex-col sm:flex-row sm:items-baseline">
                    <span className="w-52 font-bold text-slate-300 flex-shrink-0">{category}:</span>
                    <span className="text-slate-400">{skills.join(', ')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tailored Technical Projects */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-400 mb-4">
                Technical Projects (Google XYZ Action Formatted)
              </h3>
              <div className="space-y-5">
                {optimized.projects.map((proj, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-sm">{proj.name}</span>
                      {proj.technologies && proj.technologies.length > 0 && (
                        <span className="text-xs text-brand-400 font-medium">
                          ({proj.technologies.join(', ')})
                        </span>
                      )}
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                      {proj.bullet_points.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MODE 2 PROJECT ENHANCEMENTS */}
      {activeTab === 'enhancements' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <h3 className="text-sm font-bold text-amber-300 flex items-center space-x-2">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>Mode 2: Practical Architectural Recommendations</span>
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              These suggestions demonstrate high-impact technologies demanded by the target role that you can implement in your existing projects. They are strictly separated from your generated resume claims to maintain 100% integrity.
            </p>
          </div>

          <div className="space-y-4">
            {optimized.recommended_project_enhancements.map((enh, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                    <Cpu className="w-4 h-4 text-indigo-400" />
                    <span>{enh.project_name}</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {enh.target_technologies.map((t, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                      >
                        +{t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <strong className="text-slate-300 block">Suggested Concrete Enhancements:</strong>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400">
                    {enh.suggested_features.map((f, fIdx) => (
                      <li key={fIdx}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <span className="font-bold text-slate-300 flex items-center space-x-1">
                    <Layers className="w-3.5 h-3.5 text-brand-400" />
                    <span>Architectural Impact:</span>
                  </span>
                  <p className="text-slate-400">{enh.architecture_recommendation}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Contact & Profile Links Modal */}
      {isEditingContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-300">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Add, Edit, or Remove Links & Info</h3>
                  <p className="text-xs text-slate-400">Clear any field or click Remove to hide it from your resume</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingContact(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="Your Full Name"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs"
                  />
                </div>
              </div>

              {(
                [
                  {
                    key: 'linkedin' as const,
                    label: 'LinkedIn Profile URL',
                    placeholder: 'https://linkedin.com/in/your-username',
                    icon: <Linkedin className="w-4 h-4 text-blue-400 absolute left-3 top-2.5 pointer-events-none" />,
                    fullWidth: true,
                  },
                  {
                    key: 'portfolio' as const,
                    label: 'Portfolio Website URL',
                    placeholder: 'https://yourportfolio.com',
                    icon: <Globe className="w-4 h-4 text-teal-400 absolute left-3 top-2.5 pointer-events-none" />,
                    fullWidth: true,
                  },
                  {
                    key: 'github' as const,
                    label: 'GitHub URL',
                    placeholder: 'https://github.com/your-username',
                    icon: <Github className="w-4 h-4 text-purple-400 absolute left-3 top-2.5 pointer-events-none" />,
                    fullWidth: false,
                  },
                  {
                    key: 'leetcode' as const,
                    label: 'Coding Profile URL',
                    placeholder: 'https://leetcode.com/u/your-username',
                    icon: <Code2 className="w-4 h-4 text-amber-400 absolute left-3 top-2.5 pointer-events-none" />,
                    fullWidth: false,
                  },
                ]
              ).map((field) => (
                <div key={field.key} className={field.fullWidth ? 'sm:col-span-2' : ''}>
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
                      value={contactForm[field.key]}
                      onChange={(e) => setContactForm({ ...contactForm, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs"
                    />
                    {contactForm[field.key] && (
                      <button
                        type="button"
                        onClick={() => setContactForm({ ...contactForm, [field.key]: '' })}
                        title={`Remove ${field.label}`}
                        className="absolute right-2.5 top-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">Email</label>
                  {contactForm.email && (
                    <button
                      type="button"
                      onClick={() => setContactForm({ ...contactForm, email: '' })}
                      className="text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">Phone</label>
                  {contactForm.phone && (
                    <button
                      type="button"
                      onClick={() => setContactForm({ ...contactForm, phone: '' })}
                      className="text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">Location</label>
                  {contactForm.location && (
                    <button
                      type="button"
                      onClick={() => setContactForm({ ...contactForm, location: '' })}
                      className="text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={contactForm.location}
                  onChange={(e) => setContactForm({ ...contactForm, location: e.target.value })}
                  placeholder="City, State, Country"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsEditingContact(false)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveContact}
                disabled={isSavingContact}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-500/20 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSavingContact ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving & Recompiling...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save & Update Resume</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
