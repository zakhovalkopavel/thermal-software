#!/usr/bin/env python3
"""Analyze nginx access / blocked logs → report under tmp/reports/nginx/.

Security:
  - stdlib only; intended to run with PYTHONPATH cleared (wrapper does this)
  - never import source_extract; do not run via the source-extractor service
  - reads only paths resolved under an allowed input directory
  - writes only under an allowed output directory
  - block-rules file must resolve under docker/nginx/conf.d/

Usage (prefer the wrapper / make target — runs inside the python container):
  make nginx-access-report
  ./scripts/nginx-access-report.sh
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit

ACCESS_RE = re.compile(
    r"^(?P<ip>\S+) \S+ \S+ \[(?P<time>[^\]]+)\] "
    r'"(?P<method>\S+) (?P<target>\S+)(?P<proto_tail> [^"]*)?" '
    r"(?P<status>\d{3}) (?P<bytes>\S+) "
    r'"(?P<referer>[^"]*)" "(?P<ua>[^"]*)"(?: "(?P<xff>[^"]*)")?'
)

LEGIT_PREFIXES = (
    "/api/",
    "/assets/",
    "/brand/",
    "/processes/",
    "/materials/",
    "/info/",
    "/about",
    "/overview",
    "/source-extractor/",
    "/health",
    "/ssr/",
    "/favicon.ico",
    "/vite.svg",
)

SUSPICIOUS_SUBSTRINGS = (
    "wp-",
    "wordpress",
    "xmlrpc",
    "phpmyadmin",
    "pma/",
    "cgi-bin",
    "boaform",
    "actuator",
    "vendor/phpunit",
    "eval-stdin",
    "shell",
    "passwd",
    "etc/passwd",
    ".env",
    ".git",
    ".svn",
    ".aws",
    ".docker",
    "aws.yml",
    "credentials",
    "wp-config",
    "wp-login",
    "wp-admin",
    "wlwmanifest",
    "setup-config",
    "installer",
    "phpinfo",
    "adminer",
    "manager/html",
    "solr/",
    "jenkins",
    "telescope",
    "debug/default",
    "invokefunction",
    "laravel",
    "artisan",
    "composer.json",
    "package.json",
    "server-status",
    "server-info",
    "autodiscover",
    "owa/",
    "exchange",
    "ecp/",
    "portal/redlion",
)

SUSPICIOUS_SUFFIXES = (
    ".php",
    ".php.save",
    ".php.bak",
    ".php.old",
    ".php~",
    ".asp",
    ".aspx",
    ".jsp",
    ".cgi",
    ".exe",
    ".dll",
    ".sql",
    ".bak",
    ".old",
    ".swp",
    ".yml",
    ".yaml",
    ".ini",
    ".conf",
)

ALLOWED_LOG_SUFFIXES = (".log", ".json", ".txt")


def require_under(path: Path, root: Path, label: str) -> Path:
    """Resolve path and require it stays under root (no traversal)."""
    resolved = path.expanduser().resolve()
    root_resolved = root.expanduser().resolve()
    try:
        resolved.relative_to(root_resolved)
    except ValueError as exc:
        raise SystemExit(f"Refusing {label} outside {root_resolved}: {path}") from exc
    return resolved


def normalize_path(target: str) -> str:
    raw = target.split(" ", 1)[0]
    if raw.startswith("http://") or raw.startswith("https://"):
        raw = urlsplit(raw).path or "/"
    path = urlsplit(raw).path or "/"
    path = unquote(path)
    if not path.startswith("/"):
        path = "/" + path
    if len(path) > 1 and path.endswith("/"):
        path = path.rstrip("/")
    return path


def is_legit(path: str) -> bool:
    lower = path.lower()
    if lower in {
        "/",
        "/favicon.ico",
        "/vite.svg",
        "/robots.txt",
        "/sitemap.xml",
        "/.well-known/security.txt",
        "/.well-known/acme-challenge",
    }:
        return True
    if lower.startswith("/.well-known/acme-challenge/"):
        return True
    return any(lower.startswith(p) for p in LEGIT_PREFIXES)


def is_suspicious(path: str) -> bool:
    if is_legit(path):
        return False
    lower = path.lower()
    if any(s in lower for s in SUSPICIOUS_SUBSTRINGS):
        return True
    if any(lower.endswith(s) for s in SUSPICIOUS_SUFFIXES):
        return True
    if "/." in lower or lower.startswith("/."):
        return True
    return False


def client_ip(remote: str, xff: str | None) -> str:
    if xff and xff not in {"-", ""}:
        return xff.split(",")[0].strip() or remote
    return remote


def access_message(line: str) -> str | None:
    """Return nginx combined-log text from a raw or Docker json-file line."""
    text = line.strip()
    if not text:
        return None
    if text.startswith("{"):
        try:
            obj = json.loads(text)
        except json.JSONDecodeError:
            return None
        msg = obj.get("log")
        if not isinstance(msg, str):
            return None
        return msg[:-1] if msg.endswith("\n") else msg
    return text


def parse_logs(
    log_files: list[Path],
) -> tuple[Counter[str], Counter[str], Counter[str], Counter[str], dict[str, Counter[str]], int, int]:
    paths: Counter[str] = Counter()
    ips: Counter[str] = Counter()
    statuses: Counter[str] = Counter()
    suspicious_paths: Counter[str] = Counter()
    suspicious_by_ip: dict[str, Counter[str]] = defaultdict(Counter)
    access_lines = 0
    skipped = 0

    for log_path in log_files:
        with log_path.open("r", encoding="utf-8", errors="replace") as fh:
            for line in fh:
                msg = access_message(line)
                if msg is None:
                    skipped += 1
                    continue
                match = ACCESS_RE.match(msg)
                if not match:
                    skipped += 1
                    continue
                access_lines += 1
                status = match.group("status")
                statuses[status] += 1
                ip = client_ip(match.group("ip"), match.group("xff"))
                path = normalize_path(match.group("target"))
                paths[path] += 1
                ips[ip] += 1
                if is_suspicious(path):
                    suspicious_paths[path] += 1
                    suspicious_by_ip[ip][path] += 1

    return paths, ips, statuses, suspicious_paths, suspicious_by_ip, access_lines, skipped


def write_counter_tsv(path: Path, counter: Counter[str], col: str) -> None:
    with path.open("w", encoding="utf-8") as fh:
        fh.write(f"count\t{col}\n")
        for key, count in counter.most_common():
            fh.write(f"{count}\t{key}\n")


def write_suspicious_by_ip(path: Path, data: dict[str, Counter[str]]) -> None:
    rows: list[tuple[int, str, str, int]] = []
    for ip, path_counts in data.items():
        total = sum(path_counts.values())
        for probe_path, count in path_counts.most_common():
            rows.append((total, ip, probe_path, count))
    rows.sort(key=lambda row: (-row[0], row[1], -row[3], row[2]))
    with path.open("w", encoding="utf-8") as fh:
        fh.write("ip_suspicious_total\tip\tcount\tpath\n")
        for total, ip, probe_path, count in rows:
            fh.write(f"{total}\t{ip}\t{count}\t{probe_path}\n")


def load_snippet_rules(
    snippet_path: Path,
) -> tuple[list[str], list[str], list[re.Pattern[str]]]:
    exact: list[str] = []
    prefix: list[str] = []
    compiled: list[re.Pattern[str]] = []
    for raw in snippet_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        match = re.match(r"location\s+=\s+(\S+)\s*\{", line)
        if match:
            exact.append(match.group(1))
            continue
        match = re.match(r"location\s+\^~\s+(\S+)\s*\{", line)
        if match:
            prefix.append(match.group(1))
            continue
        match = re.match(r"location\s+(~\*?)\s*(.+?)\s*\{\s*$", line)
        if match and "~" in match.group(1):
            pattern = match.group(2).strip()
            flags = re.I if "*" in match.group(1) else 0
            try:
                compiled.append(re.compile(pattern, flags))
            except re.error:
                continue
    return exact, prefix, compiled


def path_blocked(
    path: str,
    exact: list[str],
    prefix: list[str],
    compiled: list[re.Pattern[str]],
) -> bool:
    if path in exact:
        return True
    if any(path.startswith(item) for item in prefix):
        return True
    return any(rx.search(path) for rx in compiled)


def write_uncovered(
    out_path: Path,
    suspicious: Counter[str],
    snippet_path: Path,
) -> tuple[int, int, int, int]:
    exact, prefix, compiled = load_snippet_rules(snippet_path)
    missed: list[tuple[int, str]] = []
    covered_hits = 0
    for path, count in suspicious.items():
        if path_blocked(path, exact, prefix, compiled):
            covered_hits += count
        else:
            missed.append((count, path))
    missed.sort(key=lambda row: (-row[0], row[1]))
    with out_path.open("w", encoding="utf-8") as fh:
        fh.write("count\tpath\n")
        for count, path in missed:
            fh.write(f"{count}\t{path}\n")
    total_paths = len(suspicious)
    covered_paths = total_paths - len(missed)
    total_hits = sum(suspicious.values())
    return covered_paths, total_paths, covered_hits, total_hits


def write_summary(
    path: Path,
    *,
    log_files: list[Path],
    access_lines: int,
    skipped: int,
    paths: Counter[str],
    ips: Counter[str],
    statuses: Counter[str],
    suspicious: Counter[str],
    coverage: tuple[int, int, int, int] | None,
) -> None:
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%SZ")
    lines = [
        f"Nginx access report — {stamp}",
        "",
        "Inputs:",
        *[f"  - {item}" for item in log_files],
        "",
        f"Parsed access lines: {access_lines}",
        f"Skipped lines: {skipped}",
        f"Unique paths: {len(paths)}",
        f"Unique IPs: {len(ips)}",
        f"Suspicious paths: {len(suspicious)}",
        "",
        "Status counts:",
        *[f"  {status}: {count}" for status, count in statuses.most_common()],
        "",
        "Top 20 suspicious paths:",
    ]
    if suspicious:
        lines.extend(f"  {count:6d}  {path}" for path, count in suspicious.most_common(20))
    else:
        lines.append("  (none)")
    if coverage is not None:
        cov_p, tot_p, cov_h, tot_h = coverage
        if tot_p:
            lines.extend(
                [
                    "",
                    "block-scanners.inc coverage of suspicious paths:",
                    f"  paths {cov_p}/{tot_p} ({100 * cov_p / tot_p:.1f}%)",
                    f"  hits  {cov_h}/{tot_h} ({100 * cov_h / tot_h:.1f}%)",
                ]
            )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def collect_log_files(logs_dir: Path) -> list[Path]:
    files = sorted(
        item
        for item in logs_dir.iterdir()
        if item.is_file() and item.suffix.lower() in ALLOWED_LOG_SUFFIXES
    )
    if not files:
        raise SystemExit(f"No log files under {logs_dir}")
    return files


def parse_args(repo_root: Path) -> argparse.Namespace:
    default_out = repo_root / "tmp" / "reports" / "nginx"
    default_logs = default_out / "raw"
    default_rules = repo_root / "docker" / "nginx" / "conf.d" / "block-scanners.inc"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=repo_root,
        help="Repository root (used for path allowlists)",
    )
    parser.add_argument(
        "--logs-dir",
        type=Path,
        default=default_logs,
        help="Directory of exported nginx logs (must be under tmp/reports/nginx)",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=default_out,
        help="Report output directory (must be under tmp/reports/nginx)",
    )
    parser.add_argument(
        "--block-rules",
        type=Path,
        default=default_rules,
        help="Nginx block-scanners.inc for coverage (must be under docker/nginx/conf.d)",
    )
    return parser.parse_args()


def main() -> int:
    repo_root = Path(__file__).resolve().parents[1]
    args = parse_args(repo_root)
    root = args.repo_root.resolve()

    reports_nginx = (root / "tmp" / "reports" / "nginx").resolve()
    conf_d = (root / "docker" / "nginx" / "conf.d").resolve()

    logs_dir = require_under(args.logs_dir, reports_nginx, "logs-dir")
    out_dir = require_under(args.out_dir, reports_nginx, "out-dir")
    block_rules = require_under(args.block_rules, conf_d, "block-rules")

    if not logs_dir.is_dir():
        raise SystemExit(f"logs-dir is not a directory: {logs_dir}")
    if not block_rules.is_file():
        raise SystemExit(f"block-rules not found: {block_rules}")

    out_dir.mkdir(parents=True, exist_ok=True)
    log_files = collect_log_files(logs_dir)

    paths, ips, statuses, suspicious, by_ip, access_lines, skipped = parse_logs(log_files)
    write_counter_tsv(out_dir / "paths-by-count.tsv", paths, "path")
    write_counter_tsv(out_dir / "ips-by-count.tsv", ips, "ip")
    write_counter_tsv(out_dir / "statuses-by-count.tsv", statuses, "status")
    write_counter_tsv(out_dir / "suspicious-paths.tsv", suspicious, "path")
    write_suspicious_by_ip(out_dir / "suspicious-by-ip.tsv", by_ip)

    coverage = write_uncovered(out_dir / "uncovered-paths.tsv", suspicious, block_rules)
    write_summary(
        out_dir / "summary.txt",
        log_files=log_files,
        access_lines=access_lines,
        skipped=skipped,
        paths=paths,
        ips=ips,
        statuses=statuses,
        suspicious=suspicious,
        coverage=coverage,
    )

    print(f"Wrote report under {out_dir}", file=sys.stderr)
    print((out_dir / "summary.txt").read_text(encoding="utf-8"), end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
