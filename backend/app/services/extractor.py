import io
import re
import uuid
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import pymupdf  # PyMuPDF
import docx

from backend.app.models.resume import (
    ContactInfo,
    EducationItem,
    ExperienceItem,
    ProjectItem,
    CertificationItem,
    ExtractedResume,
)
from backend.app.utils.text_cleaning import clean_text


class ResumeExtractor:
    """Extracts raw text, contact information, and structured sections from PDF and DOCX files."""

    EMAIL_REGEX = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
    PHONE_REGEX = re.compile(r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}")
    LINKEDIN_REGEX = re.compile(r"(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)", re.IGNORECASE)
    GITHUB_REGEX = re.compile(r"(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)", re.IGNORECASE)
    LEETCODE_REGEX = re.compile(r"(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?([a-zA-Z0-9_-]+)", re.IGNORECASE)

    SECTION_HEADERS = {
        "summary": ["summary", "professional summary", "about me", "profile", "objective"],
        "skills": ["skills", "technical skills", "technologies", "core competencies", "skills & tools", "technical proficiencies"],
        "experience": ["experience", "work experience", "employment history", "professional experience", "internships"],
        "projects": ["projects", "technical projects", "personal projects", "academic projects", "key projects", "notable projects"],
        "education": ["education", "academic background", "qualifications", "academic history"],
        "certifications": ["certifications", "licenses", "certificates", "credentials"],
        "achievements": ["achievements", "honors", "awards", "accomplishments", "publications"]
    }

    @classmethod
    def extract_from_bytes(cls, content: bytes, filename: str) -> ExtractedResume:
        """Extract text from file bytes (PDF or DOCX)."""
        ext = Path(filename).suffix.lower()
        pdf_links: List[str] = []
        if ext == ".pdf":
            raw_text = cls._extract_from_pdf(content)
            pdf_links = cls._extract_pdf_links(content)
        elif ext in [".docx", ".doc"]:
            raw_text = cls._extract_from_docx(content)
        elif ext == ".txt":
            raw_text = content.decode("utf-8", errors="ignore")
        else:
            raise ValueError(f"Unsupported file format: {ext}. Please upload a PDF or DOCX file.")

        cleaned = clean_text(raw_text)
        resume_id = str(uuid.uuid4())
        
        contact_info = cls._extract_contact_info(cleaned, filename, pdf_links=pdf_links)
        sections = cls._segment_sections(cleaned)
        
        experience = cls._parse_experience(sections.get("experience", ""))
        education = cls._parse_education(sections.get("education", ""))
        projects = cls._parse_projects(sections.get("projects", ""))
        skills = cls._parse_skills(sections.get("skills", ""))
        certifications = cls._parse_certifications(sections.get("certifications", ""))
        achievements = cls._parse_simple_list(sections.get("achievements", ""))
        summary = sections.get("summary", "").strip()

        return ExtractedResume(
            resume_id=resume_id,
            filename=filename,
            contact_info=contact_info,
            summary=summary,
            skills=skills,
            experience=experience,
            education=education,
            projects=projects,
            certifications=certifications,
            achievements=achievements,
            raw_text=cleaned,
        )

    @classmethod
    def _extract_from_pdf(cls, content: bytes) -> str:
        text_parts = []
        with pymupdf.open(stream=content, filetype="pdf") as doc:
            for page in doc:
                text_parts.append(page.get_text("text"))
        return "\n".join(text_parts)

    @classmethod
    def _extract_pdf_links(cls, content: bytes) -> List[str]:
        """Extract clickable URI annotations from PDF pages."""
        uris: List[str] = []
        try:
            with pymupdf.open(stream=content, filetype="pdf") as doc:
                for page in doc:
                    for link in page.get_links():
                        uri = (link.get("uri") or "").strip()
                        if uri and uri.lower().startswith(("http://", "https://")) and uri not in uris:
                            uris.append(uri)
        except Exception:
            pass
        return uris

    @classmethod
    def _extract_from_docx(cls, content: bytes) -> str:
        doc = docx.Document(io.BytesIO(content))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        # Also extract table text
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    paragraphs.append(row_text)
        return "\n".join(paragraphs)

    @classmethod
    def _extract_contact_info(cls, text: str, filename: str, pdf_links: Optional[List[str]] = None) -> ContactInfo:
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        pdf_links = pdf_links or []

        email_match = cls.EMAIL_REGEX.search(text)
        email = email_match.group(0) if email_match else ""
        
        phone_match = cls.PHONE_REGEX.search(text)
        phone = phone_match.group(0) if phone_match else ""
        
        linkedin_match = cls.LINKEDIN_REGEX.search(text)
        linkedin = linkedin_match.group(0) if linkedin_match else ""
        
        github_match = cls.GITHUB_REGEX.search(text)
        github = github_match.group(0) if github_match else ""

        leetcode_match = cls.LEETCODE_REGEX.search(text)
        leetcode = leetcode_match.group(0) if leetcode_match else ""

        # Check clickable PDF hyperlink annotations for real URLs
        TECH_NOISE = ("socket.io", "spring.io", "grpc.io", "swagger.io", "shields.io", "draw.io", "node.js", "express.js", "react.js")
        portfolio = ""
        for uri in pdf_links:
            u_low = uri.lower()
            if "linkedin.com/in/" in u_low and not linkedin:
                linkedin = uri
            elif "github.com/" in u_low and "github.io" not in u_low and not github:
                github = uri
            elif any(cp in u_low for cp in ("leetcode.com/", "hackerrank.com/", "codechef.com/", "codeforces.com/", "geeksforgeeks.org/")) and not leetcode:
                leetcode = uri
            elif not portfolio and not any(t in u_low for t in TECH_NOISE) and not any(d in u_low for d in ("linkedin.com", "github.com", "leetcode.com", "mailto:")):
                portfolio = uri

        # Fallback regex for explicit http(s) portfolio links in plain text (never match bare tech names like Socket.IO)
        if not portfolio:
            portfolio_match = re.search(
                r"https?:\/\/(?:www\.)?[a-zA-Z0-9-]+\.(?:vercel\.app|netlify\.app|github\.io|me|dev|app|org|tech|io|com|in)(?:\/[^\s,]*)?",
                text,
                re.IGNORECASE,
            )
            if portfolio_match:
                cand = portfolio_match.group(0)
                c_low = cand.lower()
                if not any(t in c_low for t in TECH_NOISE) and not any(d in c_low for d in ("linkedin.com", "github.com", "leetcode.com")):
                    portfolio = cand

        for attr_val in (linkedin, github, leetcode, portfolio):
            pass
        if linkedin and not linkedin.lower().startswith(("http://", "https://")):
            linkedin = f"https://{linkedin}"
        if github and not github.lower().startswith(("http://", "https://")):
            github = f"https://{github}"
        if leetcode and not leetcode.lower().startswith(("http://", "https://")):
            leetcode = f"https://{leetcode}"
        if portfolio and not portfolio.lower().startswith(("http://", "https://")):
            portfolio = f"https://{portfolio}"

        # Candidate name is typically on the very first or second line
        name = "Candidate"
        for line in lines[:5]:
            # Skip lines with email, phone, or links
            if email and email in line:
                continue
            if phone and phone in line:
                continue
            if any(k in line.lower() for k in ["linkedin", "github", "leetcode", "http", "www."]):
                continue
            if len(line.split()) in [2, 3, 4] and not any(char.isdigit() for char in line):
                name = line.strip()
                break

        # Fallback to filename if name not found cleanly
        if name == "Candidate":
            clean_fname = Path(filename).stem.replace("_", " ").replace("-", " ")
            clean_fname = re.sub(r"(?i)\bresume\b|\bcv\b", "", clean_fname).strip()
            if clean_fname:
                name = clean_fname.title()

        # Extract location if mentioned in header lines
        location = ""
        for line in lines[:8]:
            line_clean = line.strip()
            if any(term in line_clean.lower() for term in ["india", "usa", "united states", "canada", "uk", "germany", "australia", "delhi", "bangalore", "mumbai", "california", "new york", "texas", "washington", "london", "singapore"]):
                loc_cand = line_clean
                if email and email in loc_cand:
                    loc_cand = loc_cand.replace(email, "")
                if phone and phone in loc_cand:
                    loc_cand = loc_cand.replace(phone, "")
                loc_cand = re.sub(r"[|•·,;]\s*$", "", loc_cand).strip()
                loc_cand = re.sub(r"^[|•·,;]\s*", "", loc_cand).strip()
                if 2 < len(loc_cand) < 60:
                    location = loc_cand
                    break

        return ContactInfo(
            name=name,
            email=email or "",
            phone=phone or "",
            location=location,
            linkedin=linkedin or "",
            github=github or "",
            leetcode=leetcode or "",
            website=portfolio or "",
            portfolio=portfolio or "",
        )

    @classmethod
    def _segment_sections(cls, text: str) -> Dict[str, str]:
        """Split text into major standard resume sections."""
        lines = text.split("\n")
        sections: Dict[str, List[str]] = {}
        current_section = "header"
        sections[current_section] = []

        for line in lines:
            line_str = line.strip()
            if not line_str:
                continue

            # Check if this line is a section header
            clean_line = re.sub(r"[:\-_#*]", "", line_str).strip().lower()
            found_header = None

            for sec_key, header_names in cls.SECTION_HEADERS.items():
                if clean_line in header_names or any(clean_line == h for h in header_names):
                    found_header = sec_key
                    break

            if found_header:
                current_section = found_header
                if current_section not in sections:
                    sections[current_section] = []
            else:
                sections[current_section].append(line_str)

        return {k: "\n".join(v) for k, v in sections.items()}

    @classmethod
    def _parse_skills(cls, text: str) -> List[str]:
        if not text:
            return []
        skills = []
        for line in text.split("\n"):
            line = re.sub(r"^[-*•]\s*", "", line)
            # Remove category prefixes like "Languages: Python, Java"
            if ":" in line:
                _, _, line = line.partition(":")
            tokens = [t.strip() for t in re.split(r"[,|/•]", line) if t.strip()]
            for token in tokens:
                if len(token) > 1 and len(token) < 40:
                    skills.append(token)
        # Deduplicate while preserving order
        seen = set()
        deduped = []
        for s in skills:
            if s.lower() not in seen:
                seen.add(s.lower())
                deduped.append(s)
        return deduped

    @classmethod
    def _parse_experience(cls, text: str) -> List[ExperienceItem]:
        if not text:
            return []
        items: List[ExperienceItem] = []
        blocks = re.split(r"\n(?=[A-Z0-9][\w\s,]+(?:–|-|\||\bat\b|\b20\d\d\b))", text)
        for block in blocks:
            lines = [l.strip() for l in block.split("\n") if l.strip()]
            if not lines:
                continue
            title_line = lines[0]
            bullets = [l.lstrip("-*• ") for l in lines[1:] if l.startswith(("-", "*", "•")) or len(l) > 30]
            
            # Simple heuristic extraction of company and title
            company = "Company"
            title = title_line
            if " - " in title_line:
                parts = title_line.split(" - ")
                title, company = parts[0].strip(), parts[1].strip()
            elif " | " in title_line:
                parts = title_line.split(" | ")
                title, company = parts[0].strip(), parts[1].strip()

            items.append(ExperienceItem(
                company=company,
                title=title,
                bullet_points=bullets if bullets else lines[1:4]
            ))
        return items

    @classmethod
    def _parse_projects(cls, text: str) -> List[ProjectItem]:
        if not text:
            return []
        projects: List[ProjectItem] = []
        blocks = re.split(r"\n(?=[A-Z][\w\s]{2,40}(?:\||:|-|\())", text)
        if len(blocks) <= 1:
            blocks = text.split("\n\n")

        for block in blocks:
            lines = [l.strip() for l in block.split("\n") if l.strip()]
            if not lines:
                continue
            name_line = lines[0]
            name = name_line
            technologies = []
            
            # Look for tech stack in parentheses or pipe e.g., "ResumeForge (React, Python, FastAPI)"
            tech_match = re.search(r"[\(\|\[](.*?)[\)\]]", name_line)
            if tech_match:
                tech_str = tech_match.group(1)
                technologies = [t.strip() for t in re.split(r"[,|/]", tech_str) if t.strip()]
                name = name_line[:tech_match.start()].strip(" -|:")

            bullets = [l.lstrip("-*• ") for l in lines[1:] if l.startswith(("-", "*", "•")) or len(l) > 20]
            projects.append(ProjectItem(
                name=name if name else "Engineering Project",
                description=" ".join(bullets[:1]) if bullets else None,
                technologies=technologies,
                bullet_points=bullets if bullets else lines[1:3]
            ))
        return projects

    @classmethod
    def _parse_education(cls, text: str) -> List[EducationItem]:
        if not text:
            return []
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        if not lines:
            return []

        items: List[EducationItem] = []
        current: Optional[EducationItem] = None

        inst_keywords = ["university", "college", "institute", "school", "academy", "polytechnic", "iit", "nit"]
        deg_keywords = ["bachelor", "master", "phd", "b.s", "b.e", "b.tech", "m.s", "m.tech", "mba", "b.sc", "m.sc", "computer science", "engineering"]
        date_range_re = re.compile(r"((?:19|20)\d{2})\s*[-–—to]+\s*((?:19|20)\d{2}|present|expected)", re.IGNORECASE)
        gpa_re = re.compile(r"(?:cgpa|gpa)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?(?:\s*/\s*[0-9]+(?:\.[0-9]+)?)?)", re.IGNORECASE)

        for line in lines:
            # Extract dates & GPA if present on this line
            dm = date_range_re.search(line)
            gm = gpa_re.search(line)
            clean_line = date_range_re.sub("", line)
            clean_line = gpa_re.sub("", clean_line).strip(" |-–—,:")

            is_coursework = "coursework" in line.lower() or "relevant courses" in line.lower()
            is_inst = any(k in line.lower() for k in inst_keywords)
            is_deg = any(k in line.lower() for k in deg_keywords)

            if is_coursework and current is not None:
                cw_part = line.split(":", 1)[1] if ":" in line else line
                current.highlights = [c.strip() for c in re.split(r"[,|;]", cw_part) if c.strip()]
                continue

            if is_inst:
                # Could be "Degree - University" on one line or just "University ... 2023 - 2027"
                if current is not None and not current.institution:
                    current.institution = clean_line or line
                elif current is not None and not current.degree and not is_deg:
                    # Previous was maybe standalone, start new
                    items.append(current)
                    current = EducationItem(institution=clean_line or line, degree="")
                else:
                    if current is not None:
                        items.append(current)
                    if is_deg and (" - " in clean_line or " | " in clean_line):
                        sep = " - " if " - " in clean_line else " | "
                        p1, p2 = [x.strip() for x in clean_line.split(sep, 1)]
                        if any(k in p2.lower() for k in inst_keywords):
                            current = EducationItem(institution=p2, degree=p1)
                        else:
                            current = EducationItem(institution=p1, degree=p2)
                    else:
                        current = EducationItem(institution=clean_line or line, degree="")
            else:
                if current is None:
                    current = EducationItem(institution=clean_line or line, degree="")
                elif is_deg or (not current.degree and clean_line and not dm and not gm):
                    current.degree = (current.degree + " " + clean_line).strip() if current.degree else clean_line
                elif clean_line and not current.degree:
                    current.degree = clean_line

            if current is not None:
                if dm:
                    current.start_date = dm.group(1)
                    current.end_date = dm.group(2).title() if dm.group(2).lower() in ["present", "expected"] else dm.group(2)
                if gm:
                    current.gpa = gm.group(1).strip()

        if current is not None:
            items.append(current)

        # Fallback clean defaults only if degree ended up empty
        for it in items:
            if not it.degree:
                it.degree = ""

        return items

    @classmethod
    def _parse_certifications(cls, text: str) -> List[CertificationItem]:
        if not text:
            return []
        certs = []
        for line in text.split("\n"):
            line = line.strip().lstrip("-*• ")
            if line:
                certs.append(CertificationItem(name=line))
        return certs

    @classmethod
    def _parse_simple_list(cls, text: str) -> List[str]:
        if not text:
            return []
        items: List[str] = []
        for raw_line in text.split("\n"):
            stripped = raw_line.strip()
            if not stripped:
                continue
            starts_with_bullet = stripped.startswith(("-", "*", "•"))
            clean_part = stripped.lstrip("-*• ").strip()
            if not clean_part:
                continue
            if items and not starts_with_bullet:
                if items[-1].endswith("-"):
                    items[-1] = items[-1] + clean_part
                else:
                    items[-1] = items[-1] + " " + clean_part
            else:
                items.append(clean_part)
        return items
