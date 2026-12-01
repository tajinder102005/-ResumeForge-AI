import base64
import io
import logging
import shutil
import pymupdf
from pathlib import Path
from typing import Dict, Any, Optional, List
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

from backend.app.config import settings
from backend.app.models.resume import ExtractedResume, ContactInfo
from backend.app.models.job import JobDescriptionAnalysis
from backend.app.models.optimization import (
    CandidateSkillVerificationItem,
    CandidateSkillConfirmationPayload,
    OptimizedResume,
)
from backend.app.services.extractor import ResumeExtractor
from backend.app.services.jd_analyzer import JobDescriptionAnalyzer
from backend.app.services.resume_analyzer import ResumeAnalyzer
from backend.app.services.ai_service import AIService
from backend.app.services.latex_generator import LatexGenerator
from backend.app.services.compiler import LatexCompiler
from backend.app.services.docx_generator import DocxGenerator
from backend.app.services.database import DatabaseService

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("resumeforge")

app = FastAPI(
    title="ResumeForge AI API",
    description="Aggressive Job-Description-Driven ATS Resume Optimizer Engine",
    version="2.0.0",
)

# Initialize persistent SQLite database
DatabaseService.init_db()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session caches (backed by DatabaseService)
RESUME_STORE: Dict[str, ExtractedResume] = {}
JD_ANALYSIS_STORE: Dict[str, JobDescriptionAnalysis] = {}
OPTIMIZED_RESUME_STORE: Dict[str, OptimizedResume] = {}


class JobAnalysisRequest(BaseModel):
    resume_id: str
    job_description: str
    company_name: Optional[str] = ""
    job_title: Optional[str] = ""


class CompileRequest(BaseModel):
    resume_id: str
    latex_code: str


class TemplateSwitchRequest(BaseModel):
    resume_id: str
    template_name: str  # "modern" | "classic" | "tech" | "gold" | "navy" | "emerald" | "sidebar_photo"
    photo_filename: Optional[str] = None


class UpdateContactRequest(BaseModel):
    resume_id: str
    contact_info: ContactInfo
    template_name: Optional[str] = "sidebar_photo"


# Fast compiled template cache: f"{resume_id}_{template_name}" -> {latex_code}
TEMPLATE_CACHE: Dict[str, Dict[str, Any]] = {}


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ResumeForge AI Backend", "version": "2.0.0"}


@app.get("/api/status")
def system_status():
    tectonic_bin = LatexCompiler.find_tectonic()
    has_openai = bool(settings.OPENAI_API_KEY.strip())
    return {
        "status": "operational",
        "openai_configured": has_openai,
        "ai_mode": "OpenAI API" if has_openai else "Mock / Deterministic Local Engine",
        "openai_model": settings.OPENAI_MODEL if has_openai else "N/A",
        "tectonic_available": tectonic_bin is not None,
        "tectonic_path": tectonic_bin,
        "database_storage": "SQLite Persistent (backend/storage/db/resumeforge.db)",
        "available_templates": ["modern", "classic", "tech", "gold", "navy", "emerald", "sidebar_photo"],
        "export_formats": ["pdf", "tex", "docx"],
    }


@app.post("/api/resume/upload", response_model=ExtractedResume)
async def upload_resume(file: UploadFile = File(...)):
    """
    Accepts PDF or DOCX resume, extracts contact info, sections, skills, experience, and projects.
    Persists to SQLite database and in-memory cache.
    """
    filename = file.filename or "uploaded_resume.pdf"
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        extracted = ResumeExtractor.extract_from_bytes(content, filename)
        RESUME_STORE[extracted.resume_id] = extracted
        DatabaseService.save_extracted_resume(extracted, filename)
        logger.info(f"Successfully parsed & persisted resume: {extracted.resume_id} ({filename})")
        return extracted
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception("Failed to parse resume file")
        raise HTTPException(status_code=500, detail=f"Failed to process resume file: {str(e)}")


@app.post("/api/resume/contact/update")
def update_extracted_contact(req: UpdateContactRequest):
    """
    Allows any user on Stage 1 to review, enter, edit, or clear their Name, Email, Phone, Location,
    and social/coding profile links before moving to Step 2.
    """
    resume = RESUME_STORE.get(req.resume_id) or DatabaseService.get_extracted_resume(req.resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found. Please upload your resume first.")

    resume.contact_info = req.contact_info
    RESUME_STORE[req.resume_id] = resume
    DatabaseService.save_extracted_resume(resume, resume.filename)
    return {"success": True, "contact_info": resume.contact_info}


@app.post("/api/jd/analyze")
def analyze_job_description(payload: JobAnalysisRequest):
    """
    Performs deep keyword extraction across 17 technical categories,
    then compares against the uploaded resume to identify Supported vs Missing skills.
    """
    resume = RESUME_STORE.get(payload.resume_id) or DatabaseService.get_extracted_resume(payload.resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found. Please upload your resume first.")

    if not payload.job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")

    # Deep JD Analysis
    jd_analysis = JobDescriptionAnalyzer.analyze_job_description(
        job_description=payload.job_description,
        company_name=payload.company_name or "",
        job_title=payload.job_title or ""
    )
    JD_ANALYSIS_STORE[payload.resume_id] = jd_analysis
    DatabaseService.save_jd_analysis(payload.resume_id, jd_analysis)

    # Skills comparison
    verification_items = ResumeAnalyzer.compare_skills_against_resume(
        resume=resume,
        jd_analysis=jd_analysis
    )

    return {
        "jd_analysis": jd_analysis,
        "skills_verification": verification_items,
        "resume_id": payload.resume_id,
    }


@app.post("/api/optimize", response_model=OptimizedResume)
def optimize_resume(payload: CandidateSkillConfirmationPayload):
    """
    Executes Aggressive Resume Optimization incorporating candidate-confirmed skills,
    deep project tailoring, and project enhancement recommendations.
    """
    resume = RESUME_STORE.get(payload.resume_id) or DatabaseService.get_extracted_resume(payload.resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found. Please upload your resume first.")

    jd_analysis = JD_ANALYSIS_STORE.get(payload.resume_id) or DatabaseService.get_jd_analysis(payload.resume_id)
    if not jd_analysis:
        jd_analysis = JobDescriptionAnalyzer.analyze_job_description(
            job_description=payload.raw_job_description,
            company_name=payload.company_name or "",
            job_title=payload.job_title or ""
        )
        JD_ANALYSIS_STORE[payload.resume_id] = jd_analysis
        DatabaseService.save_jd_analysis(payload.resume_id, jd_analysis)

    optimized = AIService.optimize_resume(
        resume=resume,
        jd_analysis=jd_analysis,
        payload=payload
    )
    OPTIMIZED_RESUME_STORE[payload.resume_id] = optimized
    DatabaseService.save_optimized_resume(optimized, template_name="modern")
    return optimized


@app.post("/api/template/switch")
def switch_template(req: TemplateSwitchRequest):
    """
    Regenerates LaTeX source with chosen theme (modern | classic | tech | gold | navy | emerald | sidebar_photo)
    and recompiles PDF with Tectonic without re-running LLM optimization.
    Features instant cache lookup for previously compiled themes for near 0-ms switching.
    """
    optimized = OPTIMIZED_RESUME_STORE.get(req.resume_id) or DatabaseService.get_optimized_resume(req.resume_id)
    if not optimized:
        raise HTTPException(status_code=404, detail="Optimized resume not found. Please generate resume first.")

    cache_key = f"{req.resume_id}_{req.template_name}"
    cached_pdf_path = settings.STORAGE_DIR / "pdfs" / f"{req.resume_id}_{req.template_name}.pdf"
    target_pdf_path = settings.STORAGE_DIR / "pdfs" / f"{req.resume_id}.pdf"

    # Fast path: Serve from pre-compiled cache if available
    if cache_key in TEMPLATE_CACHE and cached_pdf_path.exists():
        try:
            shutil.copyfile(cached_pdf_path, target_pdf_path)
            cached_tex = TEMPLATE_CACHE[cache_key]["latex_code"]
            optimized.latex_code = cached_tex
            OPTIMIZED_RESUME_STORE[req.resume_id] = optimized
            DatabaseService.save_optimized_resume(optimized, template_name=req.template_name)
            return {
                "success": True,
                "template_name": req.template_name,
                "latex_code": cached_tex,
                "pdf_url": f"/api/download/pdf/{req.resume_id}",
                "cached": True
            }
        except Exception as e:
            logger.warning(f"Template cache copy error: {e}")

    tex_code = LatexGenerator.generate(
        optimized,
        template_name=req.template_name,
        photo_filename=req.photo_filename
    )
    optimized.latex_code = tex_code

    comp_result = LatexCompiler.compile_latex(tex_code, req.resume_id, optimized)
    if comp_result["success"]:
        optimized.pdf_generated = True
        # Cache compiled PDF file for instant repeated switches
        try:
            if target_pdf_path.exists():
                shutil.copyfile(target_pdf_path, cached_pdf_path)
            TEMPLATE_CACHE[cache_key] = {"latex_code": tex_code}
        except Exception as e:
            logger.warning(f"Could not write to template cache: {e}")

    OPTIMIZED_RESUME_STORE[req.resume_id] = optimized
    DatabaseService.save_optimized_resume(optimized, template_name=req.template_name)

    return {
        "success": comp_result["success"],
        "template_name": req.template_name,
        "latex_code": tex_code,
        "pdf_url": f"/api/download/pdf/{req.resume_id}",
        "error": comp_result.get("error")
    }


@app.post("/api/contact/update")
def update_contact_info(req: UpdateContactRequest):
    """
    Directly updates candidate contact info & profile URLs (LinkedIn, GitHub, LeetCode, Portfolio, Email, Phone, etc.),
    regenerates LaTeX markup using the active template, recompiles with Tectonic,
    and updates cache and persistent database.
    """
    optimized = OPTIMIZED_RESUME_STORE.get(req.resume_id) or DatabaseService.get_optimized_resume(req.resume_id)
    if not optimized:
        raise HTTPException(status_code=404, detail="Optimized resume not found.")

    optimized.contact_info = req.contact_info
    tpl = req.template_name or "sidebar_photo"

    # Invalidate cached template PDFs for this resume because contact info changed
    keys_to_clear = [k for k in TEMPLATE_CACHE if k.startswith(f"{req.resume_id}_")]
    for k in keys_to_clear:
        del TEMPLATE_CACHE[k]

    tex_code = LatexGenerator.generate(
        optimized,
        template_name=tpl,
        photo_filename=f"photo_{req.resume_id}.png"
    )
    optimized.latex_code = tex_code

    comp_res = LatexCompiler.compile_latex(tex_code, req.resume_id, optimized)
    if comp_res["success"]:
        optimized.pdf_generated = True
        target_pdf = settings.STORAGE_DIR / "pdfs" / f"{req.resume_id}.pdf"
        cached_pdf = settings.STORAGE_DIR / "pdfs" / f"{req.resume_id}_{tpl}.pdf"
        if target_pdf.exists():
            try:
                shutil.copyfile(target_pdf, cached_pdf)
                TEMPLATE_CACHE[f"{req.resume_id}_{tpl}"] = {"latex_code": tex_code}
            except Exception:
                pass

    OPTIMIZED_RESUME_STORE[req.resume_id] = optimized
    DatabaseService.save_optimized_resume(optimized, template_name=tpl)

    return {
        "success": comp_res["success"],
        "contact_info": optimized.contact_info,
        "latex_code": tex_code,
        "pdf_url": f"/api/download/pdf/{req.resume_id}",
        "error": comp_res.get("error")
    }


@app.post("/api/photo/upload/{resume_id}")
async def upload_photo(resume_id: str, file: UploadFile = File(...)):
    """
    Uploads candidate headshot photo, automatically auto-orients EXIF,
    center-crops to a crisp 1:1 square, resizes to 600x600, saves to storage/photos/,
    and recompiles the resume with the square executive photo theme.
    """
    photos_dir = settings.STORAGE_DIR / "photos"
    photos_dir.mkdir(parents=True, exist_ok=True)
    tex_dir = settings.STORAGE_DIR / "tex"
    tex_dir.mkdir(parents=True, exist_ok=True)
    
    photo_filename = f"photo_{resume_id}.png"
    photo_path = photos_dir / photo_filename
    tex_photo = tex_dir / photo_filename
    
    contents = await file.read()
    try:
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(contents)) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode != "RGB":
                img = img.convert("RGB")
            w, h = img.size
            min_dim = min(w, h)
            left = (w - min_dim) // 2
            top = (h - min_dim) // 2
            cropped = img.crop((left, top, left + min_dim, top + min_dim))
            resized = cropped.resize((600, 600), Image.Resampling.LANCZOS)
            resized.save(photo_path, "PNG", quality=95)
    except Exception as e:
        logger.warning(f"PIL photo processing fallback: {e}")
        with open(photo_path, "wb") as buffer:
            buffer.write(contents)

    shutil.copyfile(photo_path, tex_photo)
    
    optimized = OPTIMIZED_RESUME_STORE.get(resume_id) or DatabaseService.get_optimized_resume(resume_id)
    if optimized:
        tex_code = LatexGenerator.generate(
            optimized,
            template_name="sidebar_photo",
            photo_filename=photo_filename
        )
        optimized.latex_code = tex_code
        comp_res = LatexCompiler.compile_latex(tex_code, resume_id, optimized)
        if comp_res["success"]:
            optimized.pdf_generated = True
        OPTIMIZED_RESUME_STORE[resume_id] = optimized
        DatabaseService.save_optimized_resume(optimized, template_name="sidebar_photo")
        return {
            "success": True,
            "photo_url": f"/api/photo/{resume_id}",
            "template_name": "sidebar_photo",
            "latex_code": tex_code,
            "pdf_url": f"/api/download/pdf/{resume_id}"
        }
        
    return {"success": True, "photo_url": f"/api/photo/{resume_id}"}


@app.get("/api/photo/{resume_id}")
async def get_photo(resume_id: str):
    """Serves the uploaded headshot photo for preview."""
    photos_dir = settings.STORAGE_DIR / "photos"
    for ext in [".png", ".jpg", ".jpeg"]:
        p = photos_dir / f"photo_{resume_id}{ext}"
        if p.exists():
            media = "image/jpeg" if ext in [".jpg", ".jpeg"] else "image/png"
            return FileResponse(p, media_type=media)
    raise HTTPException(status_code=404, detail="Photo not found")


@app.post("/api/compile")
def compile_latex(req: CompileRequest):
    """
    Compiles LaTeX code into PDF and performs text validation.
    Updates in-memory cache and persistent database.
    """
    optimized = OPTIMIZED_RESUME_STORE.get(req.resume_id) or DatabaseService.get_optimized_resume(req.resume_id)
    result = LatexCompiler.compile_latex(req.latex_code, req.resume_id, optimized)
    if not result["success"]:
        return JSONResponse(status_code=400, content=result)
    
    if optimized:
        optimized.latex_code = req.latex_code
        optimized.pdf_generated = True
        DatabaseService.save_optimized_resume(optimized)

    return {
        "success": True,
        "pdf_url": f"/api/download/pdf/{req.resume_id}",
        "tex_url": f"/api/download/tex/{req.resume_id}",
        "validation": result.get("validation"),
    }


@app.get("/api/view/pdf/{resume_id}")
async def view_pdf(resume_id: str):
    """
    Streams PDF directly for in-browser visual preview (inline display with no-cache headers).
    """
    pdf_path = settings.STORAGE_DIR / "pdfs" / f"{resume_id}.pdf"
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found. Please generate the resume first.")

    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        headers={
            "Content-Disposition": "inline",
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0"
        }
    )


@app.get("/api/preview/pages/{resume_id}")
async def preview_pdf_pages(resume_id: str):
    """
    Renders high-DPI PNG page images plus exact percentage link hotspot rectangles
    so hyperlinks inside the resume preview ALWAYS open cleanly in a new browser tab
    (avoiding Chrome/Edge iframe PDFium traps).
    """
    pdf_path = settings.STORAGE_DIR / "pdfs" / f"{resume_id}.pdf"
    if not pdf_path.exists():
        optimized = OPTIMIZED_RESUME_STORE.get(resume_id) or DatabaseService.get_optimized_resume(resume_id)
        if optimized and optimized.latex_code:
            LatexCompiler.compile_latex(optimized.latex_code, resume_id, optimized)
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found. Please generate the resume first.")

    pages_out = []
    with pymupdf.open(str(pdf_path)) as doc:
        for idx, page in enumerate(doc):
            rect = page.rect
            w = float(rect.width) or 612.0
            h = float(rect.height) or 792.0
            pix = page.get_pixmap(matrix=pymupdf.Matrix(2.2, 2.2), alpha=False)
            img_b64 = base64.b64encode(pix.tobytes("png")).decode("ascii")

            links = []
            for lnk in page.get_links():
                uri = (lnk.get("uri") or "").strip()
                r = lnk.get("from")
                if not uri or r is None:
                    continue
                if not uri.lower().startswith(("http://", "https://", "mailto:")):
                    uri = f"https://{uri}"
                links.append({
                    "uri": uri,
                    "left_pct": max(0.0, (float(r.x0) / w) * 100.0 - 0.3),
                    "top_pct": max(0.0, (float(r.y0) / h) * 100.0 - 0.25),
                    "width_pct": min(100.0, ((float(r.x1 - r.x0)) / w) * 100.0 + 0.6),
                    "height_pct": min(100.0, ((float(r.y1 - r.y0)) / h) * 100.0 + 0.5),
                })

            pages_out.append({
                "page_number": idx + 1,
                "width": w,
                "height": h,
                "image_data_url": f"data:image/png;base64,{img_b64}",
                "links": links,
            })

    return {"pages": pages_out}


@app.get("/api/download/pdf/{resume_id}")
async def download_pdf(resume_id: str):
    """
    Downloads compiled PDF resume.
    """
    pdf_path = settings.STORAGE_DIR / "pdfs" / f"{resume_id}.pdf"
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF not found. Please generate the resume first.")

    return FileResponse(
        path=str(pdf_path),
        filename=f"ResumeForge_{resume_id[:8]}.pdf",
        media_type="application/pdf"
    )


@app.get("/api/download/tex/{resume_id}")
async def download_tex(resume_id: str):
    """
    Downloads raw LaTeX (.tex) resume.
    """
    tex_path = settings.STORAGE_DIR / "tex" / f"{resume_id}.tex"
    if not tex_path.exists():
        raise HTTPException(status_code=404, detail="LaTeX source file not found.")

    return FileResponse(
        path=str(tex_path),
        filename=f"ResumeForge_{resume_id[:8]}.tex",
        media_type="text/x-tex"
    )


@app.get("/api/download/docx/{resume_id}")
async def download_docx(resume_id: str):
    """
    Generates and downloads an ATS-compliant Microsoft Word (.docx) resume.
    """
    optimized = OPTIMIZED_RESUME_STORE.get(resume_id) or DatabaseService.get_optimized_resume(resume_id)
    if not optimized:
        raise HTTPException(status_code=404, detail="Optimized resume not found. Please generate resume first.")

    docx_path = DocxGenerator.generate(optimized)
    return FileResponse(
        path=str(docx_path),
        filename=f"ResumeForge_{resume_id[:8]}.docx",
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )


@app.get("/api/history")
def get_optimization_history(limit: int = 20):
    """
    Returns list of recently optimized resumes stored in the persistent database.
    """
    return DatabaseService.list_history(limit=limit)


@app.get("/api/history/{resume_id}")
def load_history_entry(resume_id: str):
    """
    Loads past optimized resume session from database.
    """
    optimized = DatabaseService.get_optimized_resume(resume_id)
    if not optimized:
        raise HTTPException(status_code=404, detail="Resume session not found.")
    OPTIMIZED_RESUME_STORE[resume_id] = optimized
    return optimized


@app.delete("/api/history/{resume_id}")
def delete_history_entry(resume_id: str):
    """
    Deletes past resume optimization entry from persistent database.
    """
    success = DatabaseService.delete_history_entry(resume_id)
    if not success:
        raise HTTPException(status_code=404, detail="Entry could not be deleted.")
    if resume_id in RESUME_STORE: del RESUME_STORE[resume_id]
    if resume_id in JD_ANALYSIS_STORE: del JD_ANALYSIS_STORE[resume_id]
    if resume_id in OPTIMIZED_RESUME_STORE: del OPTIMIZED_RESUME_STORE[resume_id]
    return {"success": True, "message": f"Resume {resume_id} deleted."}


# Mount Frontend static files for single-command full-stack execution
frontend_dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    from fastapi.staticfiles import StaticFiles
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")
