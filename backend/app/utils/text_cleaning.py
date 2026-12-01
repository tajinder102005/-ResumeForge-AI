import re
import unicodedata
from typing import List


def clean_text(text: str) -> str:
    """Normalize unicode characters, whitespace, and remove stray control characters."""
    if not text:
        return ""
    # Normalize unicode
    text = unicodedata.normalize("NFKD", text)
    # Normalize all Unicode hyphens/dashes to standard ASCII hyphen
    for dash in ["\u2010", "\u2011", "\u2012", "\u2013", "\u2014", "\u2015", "\u2212", "\u00ad", "–", "—"]:
        text = text.replace(dash, "-")
    # Replace non-standard bullets
    bullet_chars = ["•", "●", "○", "■", "▪", "▫", "◆", "◇", "➢", ""]
    for bc in bullet_chars:
        text = text.replace(bc, "\n- ")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # Collapse multiple spaces but preserve single newlines
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
    cleaned = "\n".join(lines)
    # Collapse 3+ newlines into 2
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def escape_latex(text: str) -> str:
    """
    Escape special characters for LaTeX typesetting:
    & % $ # _ { } ~ ^ \\
    """
    if not text:
        return ""

    # Normalize Unicode hyphens/dashes/smart-quotes before escaping
    for dash in ["\u2010", "\u2011", "\u2012", "\u2013", "\u2212", "\u00ad", "–"]:
        text = text.replace(dash, "-")
    text = text.replace("\u2014", "---").replace("—", "---")
    text = text.replace("\u2018", "'").replace("\u2019", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')

    # Text replacements in safe order
    replacements = [
        ('\\', r'\textbackslash{}'),
        ('&', r'\&'),
        ('%', r'\%'),
        ('$', r'\$'),
        ('#', r'\#'),
        ('_', r'\_'),
        ('{', r'\{'),
        ('}', r'\}'),
        ('~', r'\textasciitilde{}'),
        ('^', r'\textasciicircum{}'),
    ]
    
    for old, new in replacements:
        text = text.replace(old, new)
        
    return text


def escape_latex_url(url: str) -> str:
    """
    Sanitize a URL for use inside LaTeX \\href{URL}{label}.
    Unlike normal text, underscores (_) and tildes (~) must NOT be escaped
    into \\_ or \\textasciitilde{} inside hyperref URLs.
    """
    if not url:
        return ""
    u = url.strip()
    for ch, esc in [("%", r"\%"), ("#", r"\#"), ("&", r"\&")]:
        u = u.replace(ch, esc)
    return u
