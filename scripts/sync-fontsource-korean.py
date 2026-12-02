# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools[woff]==4.69.1", "pillow==13.0.0"]
# ///

from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha512
from io import BytesIO
import json
from pathlib import Path
import re
from tarfile import open as open_tar
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FAMILIES = "https://api.fontsource.org/v1/fonts?subsets=korean"
REGISTRY = "https://registry.npmjs.org"
HEADERS = {"User-Agent": "Bunny-Holes-Fonts/1.0"}
WOFF2 = re.compile(r"""url\(\s*['"]?\./(files/[^'")\s]+\.woff2)['"]?\s*\)""")
CSS_FAMILY = re.compile(r"""font-family:\s*['"]([^'"]+)['"]""")
CSS_WEIGHT = re.compile(r"font-weight:\s*(\d+(?:\s+\d+)?)\s*;")
CSS_FACE = re.compile(r"@font-face\s*\{([^}]+)\}")
CSS_RANGE = re.compile(r"unicode-range:\s*([^;]+)", re.IGNORECASE)


def download(url):
    with urlopen(Request(url, headers=HEADERS), timeout=25) as response:
        return response.read()


def read_member(archive, path):
    member = archive.getmember("package/" + path)
    if not member.isfile():
        raise ValueError(f"Expected a regular package file at {path}")
    with archive.extractfile(member) as stream:
        return stream.read()


def glyphs(data):
    with TTFont(BytesIO(data), lazy=True) as font:
        return {point for point, glyph in font.getBestCmap().items() if glyph != ".notdef"}


def served_glyphs(face, points):
    ranges = CSS_RANGE.search(face)
    if not ranges:
        return points
    allowed = set()
    for interval in ranges[1].split(","):
        value = interval.strip().lower().removeprefix("u+")
        if "?" in value:
            start = value.replace("?", "0")
            end = value.replace("?", "f")
        else:
            start, _, end = value.partition("-")
        allowed.update(range(int(start, 16), int(end or start, 16) + 1))
    return points & allowed


def create_specimen(samples):
    text = ["한글의 결을 읽다", "Aa 012345"]
    if any(ord(char) not in samples for char in text[0] if char != " "):
        text[0] = "가나다라마바사"

    preview = Image.new("RGB", (820, 270), "#1d1d1c")
    draw = ImageDraw.Draw(preview)
    fonts = {}
    for line, size, baseline in zip(text, (64, 49), (111, 209)):
        x = 38
        for char in line:
            if char == " ":
                x += size * 0.31
                continue
            path, data = samples[ord(char)]
            key = path, size
            if key not in fonts:
                with TTFont(BytesIO(data), recalcTimestamp=False) as original:
                    original.flavor = None
                    sfnt = BytesIO()
                    original.save(sfnt)
                    fonts[key] = ImageFont.truetype(BytesIO(sfnt.getvalue()), size)
            font = fonts[key]
            draw.text((x, baseline), char, font=font, anchor="ls", fill="#eeeae5")
            x += font.getlength(char)
    png = BytesIO()
    preview.save(png, format="PNG", optimize=True)
    return png.getvalue()


def summarize_coverage(points):
    blocks = [
        ("현대 한글 음절", 0xAC00, 0xD7A3),
        ("한글 호환 자모", 0x3131, 0x318E),
        ("기본 영문·숫자·기호", 0x0020, 0x007E),
        ("CJK 통합 한자", 0x4E00, 0x9FFF),
    ]
    coverage = []
    for label, first, last in blocks:
        count = sum(first <= code <= last for code in points)
        full_count = last - first + 1
        if count == full_count:
            detail = f"{count:,}자 전체"
        else:
            detail = f"{count:,} / {full_count:,}자"
        record = {"label": label, "detail": f"{detail} · U+{first:04X}–U+{last:04X}"}
        if not count:
            record["unsupported"] = True
        coverage.append(record)
    return coverage


def inspect(font):
    font_id = font["id"]
    scope = "@fontsource-variable" if font["variable"] else "@fontsource"
    package = f"{scope}/{font_id}"
    release = json.loads(download(f"{REGISTRY}/{quote(package, safe='@')}/latest"))
    if release.get("name") != package or release.get("license") != "OFL-1.1":
        raise ValueError(f"{package} does not declare the expected OFL 1.1 license")
    tarball = release["dist"]["tarball"]
    if urlsplit(tarball).hostname != "registry.npmjs.org":
        raise ValueError(f"Unexpected download domain for {package}")
    payload = download(tarball)
    integrity = "sha512-" + b64encode(sha512(payload).digest()).decode()
    if release["dist"].get("integrity") != integrity:
        raise ValueError(f"Integrity check failed for {package}")

    with open_tar(fileobj=BytesIO(payload), mode="r:gz") as archive:
        terms = read_member(archive, "LICENSE").decode("utf-8-sig")
        if not re.search(r"SIL OPEN FONT LICENSE\s+Version 1\.1", terms, re.IGNORECASE):
            raise ValueError(f"{package} has no valid OFL 1.1 text")
        meta = json.loads(read_member(archive, "metadata.json"))
        if meta["id"] != font_id or "korean" not in meta["subsets"]:
            raise ValueError(f"{package} has no verified Korean subset")
        weights = meta["weights"]
        sheets = ["index.css"] if font["variable"] else [f"{weight}.css" for weight in weights]
        coverage = []
        stylesheets = []
        family_names = set()
        formats = {"woff2"}
        samples = {}
        wanted = set(map(ord, "한글의 결을 읽다 가나다라마바사 Aa 012345"))
        specimen_sheet = "index.css" if font["variable"] else f"{min(weights, key=lambda w: abs(w - 400))}.css"
        for sheet in sheets:
            css = read_member(archive, sheet).decode()
            family_names.update(CSS_FAMILY.findall(css))
            found_weights = set(CSS_WEIGHT.findall(css))
            expected = f"{min(weights)} {max(weights)}" if font["variable"] else sheet.removesuffix(".css")
            if found_weights != {expected}:
                raise ValueError(f"Unexpected CSS weights in {package}/{sheet}: {found_weights}")
            stylesheets.append({"file": sheet, "weight": expected})
            if ".woff)" in css or '.woff")' in css or ".woff')" in css:
                formats.add("woff")
            all_points = set()
            for face in CSS_FACE.findall(css):
                path = WOFF2.search(face)
                if not path:
                    raise ValueError(f"No WOFF2 file in {package}/{sheet} font face")
                data = read_member(archive, path[1])
                points = served_glyphs(face, glyphs(data))
                all_points.update(points)
                if sheet == specimen_sheet:
                    for point in points & wanted:
                        samples[point] = path[1], data
            if not all_points:
                raise ValueError(f"No mapped WOFF2 glyphs in {package}/{sheet}")
            coverage.append(all_points)
        if len(family_names) != 1:
            raise ValueError(f"Multiple CSS family names in {package}")
        common = set.intersection(*coverage)
        required = set(map(ord, "가나다라마바사Aa012345"))
        if not required.issubset(common):
            raise ValueError(f"{package} lacks characters needed for its specimen")
        record = {
            "id": font_id,
            "family": meta["family"],
            "category": meta["category"],
            "version": release["version"],
            "package": package,
            "archive": tarball,
            "formats": sorted(formats, reverse=True),
            "weights": weights,
            "cssFamily": family_names.pop(),
            "stylesheets": stylesheets,
            "codepoints": len(common),
            "coverage": summarize_coverage(common),
        }
        preview = create_specimen(samples)
    print(f'{font_id} {release["version"]} ({len(common):,} codepoints)', flush=True)
    return record, preview


def main():
    fonts = json.loads(download(FAMILIES))
    with ThreadPoolExecutor(max_workers=6) as executor:
        validated = list(executor.map(inspect, sorted(fonts, key=lambda font: font["id"])))
    image_dir = ROOT / "src" / "assets" / "fontsource"
    image_dir.mkdir(exist_ok=True)
    for record, image in validated:
        (image_dir / f'{record["id"]}.png').write_bytes(image)
    output = ROOT / "src" / "fonts" / "fontsource-korean.json"
    output.write_text(
        json.dumps([record for record, _ in validated], ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Recorded {len(validated)} licensed Korean families")


if __name__ == "__main__":
    main()
