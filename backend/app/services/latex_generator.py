from pathlib import Path
from typing import Dict, List, Optional
from backend.app.config import settings
from backend.app.models.optimization import OptimizedResume
from backend.app.utils.text_cleaning import escape_latex, escape_latex_url

# Common Preamble Snippets
FA_COMMON = r"""\usepackage{fontawesome5}
\definecolor{navy}{RGB}{15, 43, 92}
\definecolor{iconblue}{RGB}{2, 111, 199}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}
"""

# -------------------------------------------------------------
# 1. TEMPLATE: MODERN MINIMALIST (Clean Crisp ATS Monochrome)
# -------------------------------------------------------------
TEMPLATE_MODERN = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage{lmodern}
\usepackage[left=0.5in,right=0.5in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{navy}{RGB}{20, 20, 20}
\definecolor{iconblue}{RGB}{20, 20, 20}
\definecolor{accentgreen}{RGB}{20, 20, 20}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Modern minimalist heading: bold caps, clean rule
\titleformat{\section}{\large\bfseries\uppercase}{}{0em}{}[\titlerule]
\titlespacing*{\section}{0pt}{8pt}{3pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 2. TEMPLATE: CLASSIC IVY LEAGUE (Academic Serif Elegance)
# -------------------------------------------------------------
TEMPLATE_CLASSIC = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage{times}
\usepackage[left=0.52in,right=0.52in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{navy}{RGB}{15, 43, 92}
\definecolor{iconblue}{RGB}{15, 43, 92}
\definecolor{accentgreen}{RGB}{15, 43, 92}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Classic Ivy League heading: small-caps, traditional rule
\titleformat{\section}{\large\scshape\bfseries}{}{0em}{}[\titlerule]
\titlespacing*{\section}{0pt}{8pt}{3pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 3. TEMPLATE: TECH MODERN ACCENT (Crisp Sans-Serif Navy Accent)
# -------------------------------------------------------------
TEMPLATE_TECH = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage[scaled=0.92]{helvet}
\renewcommand\familydefault{\sfdefault}
\usepackage[left=0.5in,right=0.5in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{techblue}{RGB}{15, 60, 120}
\definecolor{navy}{RGB}{15, 60, 120}
\definecolor{iconblue}{RGB}{15, 60, 120}
\definecolor{accentgreen}{RGB}{15, 60, 120}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Modern Tech Accent heading: navy colored rule & uppercase
\titleformat{\section}{\color{techblue}\large\bfseries}{}{0em}{\uppercase}[\color{techblue}\titlerule]
\titlespacing*{\section}{0pt}{8pt}{3pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 4. TEMPLATE: GOLDEN & ONYX LUXURY (Metallic Gold & Charcoal)
# -------------------------------------------------------------
TEMPLATE_GOLD = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage{lmodern}
\usepackage[left=0.5in,right=0.5in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{goldaccent}{RGB}{184, 134, 11}
\definecolor{onyxblack}{RGB}{18, 18, 18}
\definecolor{navy}{RGB}{18, 18, 18}
\definecolor{iconblue}{RGB}{184, 134, 11}
\definecolor{accentgreen}{RGB}{184, 134, 11}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Luxury Gold & Onyx heading: gold thick rule
\titleformat{\section}
  {\large\bfseries\color{onyxblack}}
  {}{0em}
  {\uppercase}
  [{\color{goldaccent}\titlerule[1.5pt]}]
\titlespacing*{\section}{0pt}{8pt}{4pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 5. TEMPLATE: NAVY BLUE BANNER (Shaded Full-Width Section Boxes)
# Matches Rohan Malhotra style from user screenshot
# -------------------------------------------------------------
TEMPLATE_NAVY = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage[scaled=0.92]{helvet}
\renewcommand\familydefault{\sfdefault}
\usepackage[left=0.5in,right=0.5in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage[explicit]{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{navyaccent}{RGB}{15, 43, 92}
\definecolor{navybanner}{RGB}{230, 238, 248}
\definecolor{navy}{RGB}{15, 43, 92}
\definecolor{iconblue}{RGB}{15, 43, 92}
\definecolor{accentgreen}{RGB}{15, 43, 92}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Shaded full-width banner heading
\titleformat{\section}
  {\normalfont\large\bfseries\color{navyaccent}}
  {}{0em}
  {\colorbox{navybanner}{\parbox{\dimexpr\linewidth-2\fboxsep}{\strut\uppercase{#1}}}}
\titlespacing*{\section}{0pt}{8pt}{4pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 6. TEMPLATE: EMERALD MODERN BANNER (Deep Forest Emerald & Mint)
# -------------------------------------------------------------
TEMPLATE_EMERALD = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage[scaled=0.92]{helvet}
\renewcommand\familydefault{\sfdefault}
\usepackage[left=0.5in,right=0.5in,top=0.42in,bottom=0.42in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage[explicit]{titlesec}
\usepackage{xcolor}
\usepackage{fontawesome5}

\definecolor{emeraldaccent}{RGB}{13, 92, 58}
\definecolor{emeraldbanner}{RGB}{233, 246, 239}
\definecolor{navy}{RGB}{13, 92, 58}
\definecolor{iconblue}{RGB}{13, 92, 58}
\definecolor{accentgreen}{RGB}{13, 92, 58}
\definecolor{bordergreen}{RGB}{13, 92, 58}
\definecolor{BORDERGREEN}{RGB}{13, 92, 58}
\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.04}

% Shaded emerald banner heading
\titleformat{\section}
  {\normalfont\large\bfseries\color{emeraldaccent}}
  {}{0em}
  {\colorbox{emeraldbanner}{\parbox{\dimexpr\linewidth-2\fboxsep}{\strut\uppercase{#1}}}}
\titlespacing*{\section}{0pt}{8pt}{4pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

__HEADER_BLOCK__

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""

# -------------------------------------------------------------
# 7. TEMPLATE: SIDEBAR WITH PHOTO AVATAR (2-Column Executive)
# Matches Michael Johnson style from user screenshot
# -------------------------------------------------------------
# 7. TEMPLATE: EXECUTIVE SQUARE PHOTO (Clean Modern Banner with Square Headshot)
# Matches Catherine Bale style from user screenshot (Image 4)
# -------------------------------------------------------------
TEMPLATE_SIDEBAR_PHOTO = r"""\documentclass[letterpaper,10pt]{article}

\usepackage[T1]{fontenc}
\usepackage[scaled=0.93]{helvet}
\renewcommand\familydefault{\sfdefault}
\usepackage[left=0.55in,right=0.55in,top=0.38in,bottom=0.38in]{geometry}
\usepackage[hidelinks,pdfnewwindow=true]{hyperref}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{xcolor}
\usepackage{graphicx}
\usepackage{tikz}
\usepackage{fontawesome5}

\definecolor{headerdark}{RGB}{15, 48, 38}      % Deep Nordic Forest Green
\definecolor{accentgreen}{RGB}{28, 102, 68}    % Rich Executive Emerald
\definecolor{accentstrip}{RGB}{28, 102, 68}    % Vertical Left Accent Strip
\definecolor{bordergreen}{RGB}{35, 120, 80}    % Crisp Emerald for rules & photo border
\definecolor{BORDERGREEN}{RGB}{35, 120, 80}    % Case-safe alias for titlesec uppercase
\definecolor{iconblue}{RGB}{28, 102, 68}       % 100% Matching Emerald Icons
\definecolor{pipesep}{RGB}{160, 185, 172}      % Soft sage pipe separator

\newcommand{\iconlink}[3]{{\color{iconblue}#1}\,\href{#2}{#3}}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\raggedright
\raggedbottom
\urlstyle{same}
\linespread{1.03}

% Modern executive heading with 1.2pt emerald rule
\titleformat{\section}
  {\large\bfseries\color{headerdark}}
  {}{0em}
  {\uppercase}
  [\vspace{1pt}{\color{bordergreen}\titlerule[1.2pt]}]
\titlespacing*{\section}{0pt}{7pt}{3pt}

\setlist[itemize]{leftmargin=0.18in, itemsep=1.5pt, parsep=0pt, topsep=2pt}

\begin{document}

% Left accent vertical strip (Catherine Bale style)
\begin{tikzpicture}[remember picture,overlay]
  \fill[accentstrip] (current page.north west) rectangle ([xshift=0.18in]current page.south west);
\end{tikzpicture}

% Header: Candidate Details on Left, Square Photo on Right
\noindent
\begin{minipage}[t]{0.74\linewidth}
  \vspace{0pt}
  {\Huge\bfseries\color{headerdark} __CANDIDATE_NAME__}\\[3pt]
  {\large\bfseries\color{accentgreen} __TARGET_ROLE__}\\[6pt]
  \small
  __PHOTO_CONTACT_LINES__
\end{minipage}%
\hfill
\begin{minipage}[t]{0.23\linewidth}
  \vspace{0pt}
  \raggedleft
  __AVATAR_BLOCK__
\end{minipage}

\vspace{5pt}
{\color{bordergreen}\hrule height 0.8pt}
\vspace{3pt}

\section{Professional Summary}
__SUMMARY__

\section{Education}
__EDUCATION_SECTION__

\section{Technical Skills}
__SKILLS_BLOCK__

\section{Technical Projects}
__PROJECTS_SECTION__

__ACHIEVEMENTS_SECTION__

\end{document}
"""


class LatexGenerator:
    """Generates standard, ATS-friendly LaTeX code supporting multiple visually striking themes."""

    TEMPLATES = {
        "modern": TEMPLATE_MODERN,
        "classic": TEMPLATE_CLASSIC,
        "tech": TEMPLATE_TECH,
        "gold": TEMPLATE_GOLD,
        "golden": TEMPLATE_GOLD,
        "navy": TEMPLATE_NAVY,
        "navy_blue": TEMPLATE_NAVY,
        "emerald": TEMPLATE_EMERALD,
        "sidebar_photo": TEMPLATE_SIDEBAR_PHOTO,
        "sidebar": TEMPLATE_SIDEBAR_PHOTO,
        "photo": TEMPLATE_SIDEBAR_PHOTO,
        "executive_photo": TEMPLATE_SIDEBAR_PHOTO,
        "square_photo": TEMPLATE_SIDEBAR_PHOTO,
    }

    @classmethod
    def generate(
        cls,
        resume: OptimizedResume,
        template_name: str = "modern",
        photo_filename: Optional[str] = None
    ) -> str:
        tpl_key = template_name.lower().strip() if template_name else "modern"
        base_template = cls.TEMPLATES.get(tpl_key, TEMPLATE_MODERN)

        contact = resume.contact_info
        raw_name = (contact.name or "Candidate Name").strip()
        if raw_name.isupper() and len(raw_name) > 3:
            raw_name = raw_name.title()
        candidate_name_esc = escape_latex(raw_name)
        email_esc = escape_latex((contact.email or "").strip())
        phone_esc = escape_latex((contact.phone or "").strip())
        loc_esc = escape_latex((contact.location or "").strip())

        def normalize_url(u: Optional[str]) -> str:
            if not u:
                return ""
            val = u.strip()
            if not val:
                return ""
            if not val.lower().startswith(("http://", "https://", "mailto:")):
                val = f"https://{val}"
            return val

        linkedin_url = normalize_url(contact.linkedin)
        github_url = normalize_url(contact.github)
        leetcode_url = normalize_url(contact.leetcode)
        
        raw_portfolio = (contact.portfolio or contact.website or "").strip()
        # Guard against LLM hallucinating tech library names (e.g. Socket.IO) as portfolio
        if raw_portfolio and any(junk in raw_portfolio.lower() for junk in ["socket.io", "express", "react", "spring", "kafka", "mongodb", "node", "supabase"]):
            portfolio_url = ""
        else:
            portfolio_url = normalize_url(raw_portfolio)

        target_role_esc = escape_latex(resume.job_title or "Software Engineer")

        # -----------------------------------------------------------------
        # Dynamic 2-Line Header Block with FontAwesome 5 Icons & Generic Labels
        # Only renders items the user actually has (LinkedIn, GitHub, LeetCode, Portfolio)
        # -----------------------------------------------------------------
        line1_items = []
        if loc_esc:
            line1_items.append(f"{{\\color{{iconblue}}\\faMapMarker*}}\\, {loc_esc}")
        if phone_esc:
            line1_items.append(f"{{\\color{{iconblue}}\\faPhone*}}\\, {phone_esc}")
        if email_esc:
            line1_items.append(f"\\iconlink{{\\faEnvelope}}{{mailto:{email_esc}}}{{{email_esc}}}")

        line2_items = []
        if linkedin_url:
            line2_items.append(f"\\iconlink{{\\faLinkedin}}{{{escape_latex_url(linkedin_url)}}}{{LinkedIn}}")
        if github_url:
            line2_items.append(f"\\iconlink{{\\faGithub}}{{{escape_latex_url(github_url)}}}{{GitHub}}")
        if leetcode_url:
            line2_items.append(f"\\iconlink{{\\faCode}}{{{escape_latex_url(leetcode_url)}}}{{Coding Profile}}")
        if portfolio_url:
            line2_items.append(f"\\iconlink{{\\faGlobe}}{{{escape_latex_url(portfolio_url)}}}{{Portfolio}}")

        sep = " \\quad{\\color{iconblue}\\textbar}\\quad "
        if line1_items or line2_items:
            h_lines = [f"{{\\Huge\\bfseries\\color{{navy}} {candidate_name_esc}}}\\\\[7pt]", "\\small"]
        else:
            h_lines = [f"{{\\Huge\\bfseries\\color{{navy}} {candidate_name_esc}}}"]
        if line1_items:
            h_lines.append(sep.join(line1_items))
        if line2_items:
            if line1_items:
                h_lines[-1] += "\\\\[5pt]"
            h_lines.append(sep.join(line2_items))

        header_block = (
            "\\begin{center}\n"
            + "    " + "\n    ".join(h_lines) + "\n"
            "\\end{center}\n"
            "\\vspace{-6pt}"
        )

        # Build photo header contact lines with generic labels
        photo_line1_items = []
        if loc_esc:
            photo_line1_items.append(f"{{\\color{{iconblue}}\\faMapMarker*}}\\, {loc_esc}")
        if phone_esc:
            photo_line1_items.append(f"{{\\color{{iconblue}}\\faPhone*}}\\, {phone_esc}")
        if email_esc:
            photo_line1_items.append(f"\\iconlink{{\\faEnvelope}}{{mailto:{email_esc}}}{{{email_esc}}}")

        photo_line2_items = []
        if linkedin_url:
            photo_line2_items.append(f"\\iconlink{{\\faLinkedin}}{{{escape_latex_url(linkedin_url)}}}{{LinkedIn}}")
        if github_url:
            photo_line2_items.append(f"\\iconlink{{\\faGithub}}{{{escape_latex_url(github_url)}}}{{GitHub}}")
        if leetcode_url:
            photo_line2_items.append(f"\\iconlink{{\\faCode}}{{{escape_latex_url(leetcode_url)}}}{{Coding Profile}}")
        if portfolio_url:
            photo_line2_items.append(f"\\iconlink{{\\faGlobe}}{{{escape_latex_url(portfolio_url)}}}{{Portfolio}}")

        photo_sep = " \\quad{\\color{pipesep}\\textbar}\\quad "
        photo_contact_parts = []
        if photo_line1_items:
            photo_contact_parts.append(photo_sep.join(photo_line1_items))
        if photo_line2_items:
            photo_contact_parts.append(photo_sep.join(photo_line2_items))
        photo_contact_lines = "\\\\[4pt]\n  ".join(photo_contact_parts) if photo_contact_parts else ""

        # Summary
        summary_esc = escape_latex(resume.summary.strip())

        # Education (1-column standard)
        edu_lines = []
        for idx, edu in enumerate(resume.education):
            inst = (edu.institution or "").strip()
            deg = (edu.degree or "").strip()
            if deg.lower() in ["degree / studies", "degree"]:
                deg = ""
            dates = f"{edu.start_date or ''} -- {edu.end_date or ''}".strip(" -")
            gpa = f"CGPA: {edu.gpa}" if edu.gpa else ""
            cw = ", ".join(edu.highlights) if edu.highlights else ""

            entry_lines = []
            if inst:
                date_str = f" \\hfill {dates}" if dates else ""
                entry_lines.append(f"\\textbf{{{escape_latex(inst)}}}{date_str}")
            if deg or gpa:
                deg_str = escape_latex(deg) if deg else ""
                gpa_str = f" \\hfill {gpa}" if (deg_str and gpa) else (gpa if gpa else "")
                entry_lines.append(f"{deg_str}{gpa_str}".strip())
            if cw:
                entry_lines.append(f"\\textit{{Relevant Coursework:}} {escape_latex(cw)}")
            if entry_lines:
                edu_lines.append("\\\\\n".join(entry_lines))

        education_section = "\\\\[4pt]\n".join(edu_lines)

        # Education (Sidebar compact)
        sidebar_edu_lines = []
        for edu in resume.education:
            inst = edu.institution or ""
            deg = edu.degree or ""
            dates = f"{edu.start_date or ''} -- {edu.end_date or ''}".strip(" -")
            gpa = f"CGPA: {edu.gpa}" if edu.gpa else ""
            if inst:
                sidebar_edu_lines.append(f"\\textbf{{{escape_latex(inst)}}}\\\\[2pt]")
            if deg:
                sidebar_edu_lines.append(f"{escape_latex(deg)}\\\\[2pt]")
            if dates or gpa:
                meta = " $|$ ".join([p for p in [dates, gpa] if p])
                sidebar_edu_lines.append(f"{meta}\\\\[6pt]")
        sidebar_education = "\n".join(sidebar_edu_lines)

        # Skills Block (1-column standard)
        skills_lines = []
        sidebar_skills_lines = []
        for cat, skills in resume.rebuilt_skills.items():
            if not skills:
                continue
            if isinstance(skills, str):
                skills = [s.strip() for s in skills.split(",") if s.strip()]
            seen = set()
            deduped = []
            for s in skills:
                s_str = str(s).strip()
                s_lower = s_str.lower()
                if s_lower not in seen and s_lower != "":
                    seen.add(s_lower)
                    deduped.append(s_str)
            if deduped:
                cat_esc = escape_latex(cat)
                skills_str = escape_latex(", ".join(deduped))
                skills_lines.append(f"\\textbf{{{cat_esc}:}} {skills_str}\\\\")
                sidebar_skills_lines.append(f"\\textbf{{{cat_esc}:}}\\\\ {skills_str}\\\\[4pt]")

        skills_block = "\n".join(skills_lines)
        sidebar_skills = "\n".join(sidebar_skills_lines)

        # Sidebar Contact Block with FontAwesome Icons (conditional)
        sb_contacts = []
        if loc_esc:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faMapMarker*}}\\, {loc_esc}\\\\[4pt]")
        if phone_esc:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faPhone*}}\\, {phone_esc}\\\\[4pt]")
        if email_esc:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faEnvelope}}\\, \\href{{mailto:{email_esc}}}{{{email_esc}}}\\\\[4pt]")
        if linkedin_url:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faLinkedin}}\\, \\href{{{escape_latex_url(linkedin_url)}}}{{LinkedIn}}\\\\[4pt]")
        if github_url:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faGithub}}\\, \\href{{{escape_latex_url(github_url)}}}{{GitHub}}\\\\[4pt]")
        if leetcode_url:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faCode}}\\, \\href{{{escape_latex_url(leetcode_url)}}}{{Coding Profile}}\\\\[4pt]")
        if portfolio_url:
            sb_contacts.append(f"{{\\color{{accentgold}}\\faGlobe}}\\, \\href{{{escape_latex_url(portfolio_url)}}}{{Portfolio}}\\\\[4pt]")
        sidebar_contact = "\n".join(sb_contacts)

        # Avatar Block (for sidebar_photo)
        tex_dir = settings.STORAGE_DIR / "tex"
        photos_dir = settings.STORAGE_DIR / "photos"
        photo_found = None

        if photo_filename:
            for d in [tex_dir, photos_dir]:
                p = d / photo_filename
                if p.exists():
                    photo_found = p.resolve().as_posix()
                    break

        if not photo_found:
            for ext in [".png", ".jpg", ".jpeg"]:
                for d in [tex_dir, photos_dir]:
                    candidate = d / f"photo_{resume.resume_id}{ext}"
                    if candidate.exists():
                        photo_found = candidate.resolve().as_posix()
                        break
                if photo_found:
                    break

        if photo_found:
            avatar_block = (
                r"\begin{tikzpicture}" + "\n"
                r"  \draw[bordergreen, line width=1.2pt, rounded corners=3.5pt] (-0.02in,-0.02in) rectangle (1.27in, 1.27in);" + "\n"
                r"  \clip[rounded corners=2.5pt] (0,0) rectangle (1.25in, 1.25in);" + "\n"
                f"  \\node[anchor=south west, inner sep=0pt] at (0,0) {{\\includegraphics[width=1.25in,height=1.25in]{{{photo_found}}}}};" + "\n"
                r"\end{tikzpicture}"
            )
        else:
            avatar_block = (
                r"\begin{tikzpicture}" + "\n"
                r"  \draw[bordergreen, fill=accentgreen!10, line width=1.2pt, rounded corners=3.5pt] (0,0) rectangle (1.25in, 1.25in);" + "\n"
                r"  \node at (0.625in, 0.625in) {\color{accentgreen}\Huge\faUser};" + "\n"
                r"\end{tikzpicture}"
            )

        # Projects Section
        proj_blocks = []
        known_tech_keywords = {
            "java", "python", "c++", "c#", "javascript", "typescript", "sql", "react", "angular", "node.js",
            "spring boot", "spring cloud", "postgresql", "mysql", "mongodb", "redis", "docker", "kubernetes",
            "aws", "gcp", "azure", "rabbitmq", "kafka", "express.js", "socket.io", "pinecone", "gemini",
            "supabase", "graphql", "restful apis", "rest apis", "jwt", "oauth", "eureka", "resilience4j"
        }

        for p in resume.projects:
            raw_techs = list(p.technologies) if p.technologies else []
            raw_bullets = list(p.bullet_points) if p.bullet_points else []

            # Check if first bullet point is actually a list of technologies
            if raw_bullets:
                first_bullet = raw_bullets[0].strip().lstrip("-*• ")
                parts = [part.strip().lower() for part in first_bullet.split(",") if part.strip()]
                action_words = {"built", "developed", "designed", "implemented", "architected", "engineered",
                                "created", "optimized", "integrated", "spearheaded", "leveraged", "orchestrated",
                                "scaled", "configured", "solved", "earned"}
                first_word = first_bullet.split()[0].lower().rstrip(":,") if first_bullet.split() else ""
                if first_word not in action_words and len(parts) >= 2:
                    tech_matches = sum(1 for part in parts if any(k in part for k in known_tech_keywords))
                    if tech_matches >= len(parts) * 0.4:
                        if not raw_techs:
                            raw_techs = [part.strip() for part in first_bullet.split(",") if part.strip()]
                        raw_bullets = raw_bullets[1:]

            # Merge any bullets that were accidentally split across newlines
            clean_bullets = []
            for b in raw_bullets:
                b_stripped = b.strip().lstrip("-*• ")
                if not b_stripped:
                    continue
                if clean_bullets and (
                    clean_bullets[-1].endswith("-")
                    or b_stripped[0].islower()
                    or clean_bullets[-1].endswith((',', 'and', 'with', 'for', 'the', 'or', 'under', 'to'))
                ):
                    if clean_bullets[-1].endswith("-"):
                        clean_bullets[-1] = clean_bullets[-1] + b_stripped
                    else:
                        clean_bullets[-1] = clean_bullets[-1] + " " + b_stripped
                else:
                    clean_bullets.append(b_stripped)

            # Format project heading with clean name and subtitle
            proj_name = p.name.strip()
            name_part = proj_name
            sub_part = ""
            for sep in [" — ", " - ", " – "]:
                if sep in proj_name:
                    splits = proj_name.split(sep, 1)
                    name_part = splits[0].strip()
                    sub_part = splits[1].strip()
                    break

            name_esc = escape_latex(name_part)
            sub_esc = escape_latex(sub_part)
            techs_esc = escape_latex(", ".join(raw_techs)) if raw_techs else ""

            if sub_part and techs_esc:
                heading = f"\\textbf{{{name_esc}}} $|$ \\textit{{{sub_esc}}} \\hfill \\textit{{{techs_esc}}}"
            elif techs_esc:
                heading = f"\\textbf{{{name_esc}}} \\hfill \\textit{{{techs_esc}}}"
            elif sub_part:
                heading = f"\\textbf{{{name_esc}}} $|$ \\textit{{{sub_esc}}}"
            else:
                heading = f"\\textbf{{{name_esc}}}"

            bullets_latex = []
            for b in clean_bullets[:3]: # Keep to top 3 bullets for 1-page compliance
                b_clean = escape_latex(b)
                if b_clean:
                    bullets_latex.append(f"  \\item {b_clean}")

            if not bullets_latex:
                continue

            bullets_str = "\n".join(bullets_latex)
            proj_entry = (
                f"{heading}\n"
                f"\\begin{{itemize}}\n"
                f"{bullets_str}\n"
                f"\\end{{itemize}}"
            )
            proj_blocks.append(proj_entry)
        projects_section = "\n\n".join(proj_blocks)

        # Achievements Section (merge any wrapped continuation fragments)
        raw_achievements = resume.achievements or []
        achievements_list = []
        for a in raw_achievements:
            a_str = str(a).strip().lstrip("-*• ")
            if not a_str:
                continue
            if achievements_list and (
                achievements_list[-1].endswith("-")
                or a_str[0].islower()
                or achievements_list[-1].endswith((',', 'and', 'with', 'for', 'the', 'or', 'under', 'to'))
            ):
                if achievements_list[-1].endswith("-"):
                    achievements_list[-1] = achievements_list[-1] + a_str
                else:
                    achievements_list[-1] = achievements_list[-1] + " " + a_str
            else:
                achievements_list.append(a_str)

        if achievements_list:
            ach_bullets = "\n".join([f"  \\item {escape_latex(a)}" for a in achievements_list])
            achieve_section = (
                f"\\section{{Achievements}}\n"
                f"\\begin{{itemize}}\n"
                f"{ach_bullets}\n"
                f"\\end{{itemize}}"
            )
        else:
            achieve_section = ""

        tex = base_template
        tex = tex.replace("__HEADER_BLOCK__", header_block)
        tex = tex.replace("__CANDIDATE_NAME__", candidate_name_esc)
        tex = tex.replace("__TARGET_ROLE__", target_role_esc)
        tex = tex.replace("__LOCATION__", loc_esc)
        tex = tex.replace("__PHONE__", phone_esc)
        tex = tex.replace("__EMAIL__", email_esc)
        tex = tex.replace("__PHOTO_CONTACT_LINES__", photo_contact_lines)
        tex = tex.replace("__LINKEDIN_URL__", escape_latex_url(linkedin_url))
        tex = tex.replace("__GITHUB_URL__", escape_latex_url(github_url))
        tex = tex.replace("__LEETCODE_URL__", escape_latex_url(leetcode_url))
        tex = tex.replace("__PORTFOLIO_URL__", escape_latex_url(portfolio_url))
        tex = tex.replace("__AVATAR_BLOCK__", avatar_block)
        tex = tex.replace("__SUMMARY__", summary_esc)

        if education_section:
            tex = tex.replace("__EDUCATION_SECTION__", education_section)
        else:
            # If no education, remove the section cleanly
            tex = tex.replace("\\section{Education}\n__EDUCATION_SECTION__\n\n", "")
            tex = tex.replace("\\section{Education}\n__EDUCATION_SECTION__", "")

        tex = tex.replace("__SKILLS_BLOCK__", skills_block)
        tex = tex.replace("__PROJECTS_SECTION__", projects_section)

        if achieve_section:
            tex = tex.replace("__ACHIEVEMENTS_SECTION__", achieve_section)
        else:
            tex = tex.replace("__ACHIEVEMENTS_SECTION__", "")
        
        # Legacy sidebar placeholders (if any)
        tex = tex.replace("__SIDEBAR_CONTACT__", sidebar_contact)
        tex = tex.replace("__SIDEBAR_SKILLS__", sidebar_skills)
        tex = tex.replace("__SIDEBAR_EDUCATION__", sidebar_education)

        return tex
