"""Build an offline presentation and an independently unpackable source kit."""
import argparse
import base64
import hashlib
import html
import json
import mimetypes
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parent
INLINE = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\))")


def inline(text):
    text = re.sub(r"<!--/?case(?::[\w.]+)?-->", "", text)
    def format_part(part):
        if part.startswith("**") and part.endswith("**"):
            return "<strong>" + html.escape(part[2:-2]) + "</strong>"
        if part.startswith("`") and part.endswith("`"):
            return "<code>" + html.escape(part[1:-1]) + "</code>"
        match = re.fullmatch(r"\[([^\]]+)\]\(([^\s)]+)\)", part)
        if match:
            title, url = match.groups()
            return f'<a href="{html.escape(url, quote=True)}">{html.escape(title)}</a>'
        return html.escape(part)
    return "".join(format_part(part) for part in INLINE.split(text))


def article(text):
    """Render the paragraphs, headings and pipe tables used in PROJECT.md."""
    out = []
    table_open = False
    in_code = False
    for line in text.splitlines() + [""]:
        if line.startswith("```"):
            out.append("</code></pre>" if in_code else "<pre><code>")
            in_code = not in_code
            continue
        if in_code:
            out.append(html.escape(line))
            continue
        if line.startswith("|"):
            cells = [part.strip() for part in line.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells):
                continue
            tag = "td" if table_open else "th"
            row = "<tr>" + "".join(f"<{tag}>{inline(cell)}</{tag}>" for cell in cells) + "</tr>"
            if table_open:
                out.append(row)
            else:
                out.append("<table><thead>" + row + "</thead><tbody>")
                table_open = True
            continue
        if table_open:
            out.append("</tbody></table>")
            table_open = False
        if not line.strip():
            continue
        if line.startswith("# "):
            out.append("<h1>" + inline(line[2:]) + "</h1>")
        elif line.startswith("## "):
            out.append('<h2 class="chapter">' + inline(line[3:]) + "</h2>")
        else:
            out.append("<p>" + inline(line) + "</p>")
    return "\n".join(out)


def document(filename, title, label):
    body = article((ROOT / filename).read_text(encoding="utf-8-sig"))
    css = (ROOT / "print.css").read_text(encoding="utf-8")
    return f'''<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<style>{css}</style><main><header>{html.escape(label)} <span>Промышленный интернет вещей</span></header>
{body}</main></html>'''


def data_url(source):
    mime = mimetypes.guess_type(source.name)[0] or "application/octet-stream"
    return f"data:{mime};base64," + base64.b64encode(source.read_bytes()).decode("ascii")


def standalone(dossier):
    page = (ROOT / "index.html").read_text(encoding="utf-8-sig")
    font_license = (ROOT / "assets" / "Inter-OFL.txt").read_text(encoding="utf-8-sig")
    def bundle_style(match):
        source = ROOT / match.group(1)
        css = source.read_text(encoding="utf-8-sig")
        css = re.sub(r"url\(['\"]?(assets/[^)'\"]+)['\"]?\)",
                     lambda asset: "url(" + data_url(source.parent / asset.group(1)) + ")", css)
        return "<style>" + css + "</style>"
    page, count = re.subn(r'<link rel="stylesheet" href="([^"]+)"\s*/?>', bundle_style, page)
    if not count:
        raise ValueError("Cannot locate application stylesheets")
    page = page.replace("<style>", "<style>/* " + font_license.replace("*/", "* /") + " */\n", 1)
    scripts = []
    def bundle_script(match):
        contents = (ROOT / match.group(1)).read_text(encoding="utf-8-sig")
        scripts.append("<script>" + contents.replace("</script", r"<\/script") + "</script>")
        return ""
    page = re.sub(r'<script src="([^"]+)"[^>]*></script>', bundle_script, page)
    if not scripts:
        raise ValueError("Cannot locate research data or dashboard scripts")
    # All local downloads and the dossier are available when only this one HTML is sent.
    attachments = {}
    attachments["live_economics/drivers.csv"] = data_url(ROOT / "live_economics" / "drivers.csv")
    for path in (ROOT / "research" / "results").iterdir():
        if path.suffix in (".csv", ".json"):
            attachments["research/results/" + path.name] = data_url(path)
    for href in re.findall(r'<a\b[^>]*\bhref="(shift/results/[^"]+\.(?:csv|json))"', page):
        attachments[href] = data_url(ROOT / href)
    manual = document("research/README.md", "Воспроизведение исследований", "Методика эксперимента")
    manual = manual.replace('href="results/', 'href="research/results/')
    quickstart = document("README.md", "Как начать показ", "Инструкция")
    def zip_only(match):
        return match.group(2) + " (в ZIP-комплекте)"
    file_link = r'<a href="(inputs/[^"]+|research/inputs/|research/results/web-data.js)">([^<]+)</a>'
    manual = re.sub(file_link, zip_only, manual)
    quickstart = re.sub(file_link, zip_only, quickstart)
    manual_src = json.dumps(manual, ensure_ascii=False).replace("<", r"\u003c")
    quickstart_src = json.dumps(quickstart, ensure_ascii=False).replace("<", r"\u003c")
    dossier_src = json.dumps(dossier, ensure_ascii=False).replace("<", r"\u003c")
    def portable_shift_document(source, title):
        # srcdoc resolves relative URLs against the single HTML. Normalize shift/
        # document links once, preserving downloads and the enclosing modal.
        content = document("shift/" + source, title, "Диспетчерская")
        doc_aliases = {"shift/REPORT.md": "shift/report.html",
                       "research/README.md": "research/method.html"}
        def normalize(match):
            href = match.group(1)
            if href.startswith(("http:", "https:", "#")):
                return match.group(0)
            target = (ROOT / "shift" / href).resolve()
            path = target.relative_to(ROOT).as_posix()
            if not target.is_file():
                raise ValueError(f"Broken link in {source}: {href}")
            if target.suffix.lower() in (".csv", ".json", ".py", ".cjs") and path not in attachments:
                attachments[path] = data_url(target)
            return '<a href="' + doc_aliases.get(path, path) + '"'
        return re.sub(r'<a href="([^"]+)"', normalize, content)

    shift_report = portable_shift_document("REPORT.md", "Сквозная очередь и экономика площадки")
    shift_src = json.dumps(shift_report, ensure_ascii=False).replace("<", r"\u003c")
    modules = portable_shift_document("MODULES.md", "Реализация модулей")
    modules_src = json.dumps(modules, ensure_ascii=False).replace("<", r"\u003c")
    network_report = portable_shift_document("network-report.md", "Экономика сети постов")
    network_src = json.dumps(network_report, ensure_ascii=False).replace("<", r"\u003c")
    show = document("live/SHOW.md", "Последняя паллета", "Сценарий показа")
    show_src = json.dumps(show, ensure_ascii=False).replace("<", r"\u003c")
    driver_page = (ROOT / "live_economics" / "drivers.html").read_text(encoding="utf-8-sig")
    drivers_src = json.dumps(driver_page, ensure_ascii=False).replace("<", r"\u003c")
    extras = rf'''<dialog id="portable-dossier" aria-label="Документация проекта" style="padding:0;border:1px solid #aaa;width:min(95vw,1000px);height:90vh;background:white;color:#1b222a;max-width:95vw">
<button id="portable-close" type="button" style="float:right;margin:8px 16px;padding:8px 16px;cursor:pointer">Закрыть</button>
<iframe title="Документация" style="width:100%;height:calc(100% - 55px);border:0"></iframe></dialog>
<script>
const portableDocs = {{"project.html":{dossier_src},"README.md":{quickstart_src},"research/README.md":{manual_src},"research/method.html":{manual_src},"shift/report.html":{shift_src},"shift/network-report.md":{network_src},"shift/modules.html":{modules_src},"show.html":{show_src},"live_economics/drivers.html":{drivers_src}}};
const portableDownloads = {json.dumps(attachments)};
const docDialog = document.getElementById("portable-dossier");
const docFrame = docDialog.querySelector("iframe");
function portableClick(e) {{
 const a=e.target.closest("a"); if(!a)return;
 const href=(a.getAttribute("href")||"").replace(/^\.\//,"");
 if(href in portableDocs) {{e.preventDefault();docFrame.srcdoc=portableDocs[href];if(!docDialog.open)docDialog.showModal();}}
 else if(href in portableDownloads) {{a.href=portableDownloads[href];a.download=href.split("/").pop();}}
 else if(docDialog.open && href==="index.html") {{e.preventDefault();docDialog.close();}}
 else if(docDialog.open && /^https?:/.test(href)) {{a.target="_blank";a.rel="noopener noreferrer";}}
}}
document.addEventListener("click", portableClick, true);
docFrame.addEventListener("load",()=>docFrame.contentDocument.addEventListener("click",portableClick,true));
document.getElementById("portable-close").addEventListener("click",()=>docDialog.close());
</script>'''
    return page.replace("</body>", "\n".join(scripts) + extras + "</body>")


def build(output, include_pdf=False):
    output = output.resolve()
    if output == ROOT or ROOT in output.parents:
        raise ValueError("Choose a distribution folder outside the source kit")
    output.mkdir(parents=True, exist_ok=True)
    dossier = document("PROJECT.md", "Цифровой двойник отгрузки полимеров · Паспорт проекта", "Паспорт конкурсного проекта")
    (ROOT / "project.html").write_text(dossier, encoding="utf-8", newline="\n")
    method = document("research/README.md", "Воспроизведение исследований", "Методика эксперимента")
    (ROOT / "research" / "method.html").write_text(method, encoding="utf-8", newline="\n")
    shift_report = document("shift/REPORT.md", "Сквозная очередь и экономика площадки", "Отчёт о смене")
    (ROOT / "shift" / "report.html").write_text(shift_report, encoding="utf-8", newline="\n")
    modules = document("shift/MODULES.md", "Реализация модулей", "Готовность прототипа")
    (ROOT / "shift" / "modules.html").write_text(modules, encoding="utf-8", newline="\n")
    show = document("live/SHOW.md", "Последняя паллета", "Сценарий показа")
    (ROOT / "show.html").write_text(show, encoding="utf-8", newline="\n")
    single = output / "MTS-Dispatch.html"
    single.write_text(standalone(dossier), encoding="utf-8", newline="\n")
    for extension in ("html", "csv"):
        driver_source = ROOT / "live_economics" / ("drivers." + extension)
        (output / ("MTS-Drivers." + extension)).write_bytes(driver_source.read_bytes())
    kit = output / "MTS-Dispatch-Kit.zip"
    pdf = output / "MTS-Project.pdf"
    if include_pdf and not pdf.is_file():
        raise FileNotFoundError("Place the printed project dossier in " + str(pdf))
    with zipfile.ZipFile(kit, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
        for path in sorted(ROOT.rglob("*")):
            rel = path.relative_to(ROOT)
            if (not path.is_file() or any(part in {"__pycache__", ".git", ".pytest_cache"} for part in rel.parts)
                    or path.name == ".env" or path.name.endswith((".env", ".sqlite", ".sqlite3", ".pyc"))):
                continue
            info = zipfile.ZipInfo("MTS-Dispatch/" + rel.as_posix(), date_time=(2026, 11, 30, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
        if include_pdf:
            for report in (pdf, output / "MTS-Shift-Report.pdf"):
                info = zipfile.ZipInfo("MTS-Dispatch/" + report.name, date_time=(2026, 11, 30, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, report.read_bytes())
    for path in (single, kit):
        print(path.name, path.stat().st_size, hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=ROOT.parent / "demo")
    parser.add_argument("--include-pdf", action="store_true", help="Add the printed PDF from the output folder")
    args = parser.parse_args()
    build(args.output, args.include_pdf)
