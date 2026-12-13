#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT_DIR / "DIAGRAMS"
OUTPUT_FILE = OUTPUT_DIR / "architecture.md"
EXCLUDED_DIRS = {"node_modules", "dist", "coverage", ".git"}

ROUTE_RE = re.compile(r"""\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]""")


def sanitize_id(raw: str) -> str:
    return re.sub(r"[^A-Za-z0-9_]", "_", raw)


def count_prod_files(directory: Path) -> tuple[int, int]:
    files = 0
    lines = 0
    if not directory.exists():
        return (0, 0)
    for dirpath, dirnames, filenames in os.walk(directory):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDED_DIRS)
        for filename in sorted(filenames):
            path = Path(dirpath) / filename
            if path.suffix not in {".ts", ".svelte", ".js", ".css"}:
                continue
            if (
                ".test." in filename
                or ".spec." in filename
                or "test-support" in path.parts
                or path.stem == "test-support"
                or filename == "counter-test-game.ts"
            ):
                continue
            files += 1
            lines += len(path.read_text(encoding="utf-8", errors="ignore").splitlines())
    return (files, lines)


def load_workspaces() -> list[dict[str, object]]:
    root_pkg = json.loads((ROOT_DIR / "package.json").read_text(encoding="utf-8"))
    workspaces: list[dict[str, object]] = []
    for rel in root_pkg.get("workspaces", []):
        pkg_dir = ROOT_DIR / rel
        pkg_json = json.loads((pkg_dir / "package.json").read_text(encoding="utf-8"))
        name = str(pkg_json["name"])
        deps = sorted(
            dep
            for dep in {
                *pkg_json.get("dependencies", {}).keys(),
                *pkg_json.get("devDependencies", {}).keys(),
            }
            if dep.startswith("@local/")
        )
        file_count, line_count = count_prod_files(pkg_dir / "src")
        workspaces.append(
            {
                "rel": rel,
                "name": name,
                "deps": deps,
                "files": file_count,
                "lines": line_count,
            }
        )
    return workspaces


def collect_server_routes() -> list[tuple[str, str, str]]:
    routes_dir = ROOT_DIR / "apps" / "server" / "src" / "routes"
    routes: list[tuple[str, str, str]] = []
    if not routes_dir.exists():
        return routes
    for path in sorted(routes_dir.glob("*.ts")):
        if ".test." in path.name:
            continue
        text = path.read_text(encoding="utf-8")
        for method, route in ROUTE_RE.findall(text):
            routes.append((path.stem, method.upper(), route))
    return routes


def collect_web_structure() -> tuple[list[str], list[str], dict[str, list[str]]]:
    web_src = ROOT_DIR / "apps" / "web" / "src"
    pages = sorted(p.stem for p in (web_src / "pages").glob("*.svelte")) if (web_src / "pages").exists() else []
    components = (
        sorted(p.stem for p in (web_src / "components").glob("*.svelte"))
        if (web_src / "components").exists()
        else []
    )
    game_dirs: dict[str, list[str]] = {}
    games_root = web_src / "games"
    if games_root.exists():
        for child in sorted(games_root.iterdir()):
            if child.is_dir():
                game_dirs[child.name] = sorted(
                    p.name
                    for p in child.iterdir()
                    if p.is_file() and ".test." not in p.name and p.suffix in {".ts", ".svelte"}
                )
    return (pages, components, game_dirs)


def collect_server_modules() -> dict[str, list[str]]:
    server_src = ROOT_DIR / "apps" / "server" / "src"
    groups: dict[str, list[str]] = {}
    for subdir in ("routes", "database", "games"):
        target = server_src / subdir
        if target.exists():
            groups[subdir] = sorted(
                p.stem for p in target.glob("*.ts") if ".test." not in p.name
            )
    return groups


def render_markdown() -> str:
    workspaces = load_workspaces()
    routes = collect_server_routes()
    server_groups = collect_server_modules()
    pages, components, game_dirs = collect_web_structure()

    lines: list[str] = [
        "# Architecture Diagrams",
        "",
        "Generated from source by `./generate_diagrams.py`.",
        "",
        "## 1. Workspace Dependency Graph",
        "",
        "```mermaid",
        "flowchart LR",
    ]

    for ws in workspaces:
        node_id = sanitize_id(str(ws["name"]))
        label = f'{ws["name"]} ({ws["files"]} files, {ws["lines"]} LOC)'
        lines.append(f'    {node_id}["{label}"]')

    for ws in workspaces:
        src_id = sanitize_id(str(ws["name"]))
        for dep in ws["deps"]:
            dst_id = sanitize_id(str(dep))
            lines.append(f"    {src_id} --> {dst_id}")

    lines.extend(
        [
            "```",
            "",
            "## 2. Server Modules & HTTP API",
            "",
            "```mermaid",
            "flowchart TD",
            '    app["apps/server/src/app.ts"]',
        ]
    )

    for group_name, modules in server_groups.items():
        group_id = sanitize_id(f"server_{group_name}")
        lines.append(f'    subgraph {group_id}["server/{group_name}"]')
        for mod in modules:
            lines.append(f'        {sanitize_id(f"{group_name}_{mod}")}["{mod}"]')
        lines.append("    end")
        lines.append(f"    app --> {group_id}")

    lines.extend(
        [
            "```",
            "",
            "### Registered HTTP Endpoints",
            "",
        ]
    )

    for module_name, method, route in routes:
        lines.append(f"- `{method} {route}` (`routes/{module_name}.ts`)")

    lines.extend(
        [
            "",
            "## 3. Web App Pages & Game Modules",
            "",
            "```mermaid",
            "flowchart TD",
            '    router["apps/web/src/App.svelte"]',
            '    subgraph web_pages["Pages"]',
        ]
    )

    for page in pages:
        lines.append(f'        {sanitize_id(f"page_{page}")}["{page}"]')
    lines.append("    end")
    lines.append("    router --> web_pages")

    lines.append('    subgraph web_games["Game Adapters & Screens"]')
    for game_name, game_files in game_dirs.items():
        lines.append(
            f'        {sanitize_id(f"game_{game_name}")}["{game_name} ({len(game_files)} files)"]'
        )
    lines.append("    end")
    lines.append('    page_PlayPage --> web_games')

    lines.append('    subgraph web_components["Shared Components"]')
    for comp in components:
        lines.append(f'        {sanitize_id(f"comp_{comp}")}["{comp}"]')
    lines.append("    end")
    lines.append("    web_pages --> web_components")
    lines.extend(
        [
            "```",
            "",
            "## 4. Production Footprint Summary",
            "",
            "| Workspace | Path | Prod Files | Prod LOC |",
            "| --- | --- | ---: | ---: |",
        ]
    )

    total_files = 0
    total_lines = 0
    for ws in workspaces:
        files = int(ws["files"])
        loc = int(ws["lines"])
        total_files += files
        total_lines += loc
        lines.append(f'| `{ws["name"]}` | `{ws["rel"]}` | {files} | {loc} |')
    lines.append(f"| **Total** | | **{total_files}** | **{total_lines}** |")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(render_markdown(), encoding="utf-8")
    print(f"Wrote {OUTPUT_FILE.relative_to(ROOT_DIR)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
