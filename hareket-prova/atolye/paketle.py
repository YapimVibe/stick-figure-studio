"""Export the local workshop player as one offline HTML file."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parent
source = (root / "index.html").read_text(encoding="utf8")

def inline_script(match):
    code = (root / match[1]).read_text(encoding="utf8")
    return "<script>" + code.replace("</script>", r"<\/script>") + "</script>"

def inline_font(match):
    data = base64.b64encode((root / match[1]).read_bytes()).decode("ascii")
    return f"url(data:font/ttf;base64,{data})"

source = re.sub(r'<script src="([^"]+)"></script>', inline_script, source)
source = re.sub(r'url\(([^)]+\.ttf)\)', inline_font, source)
source = re.sub(r'<a href="\.\./parkur/index.html">.*?</a>', '', source)
(root / "izle.html").write_text(source, encoding="utf8")
