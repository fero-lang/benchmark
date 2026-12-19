#!/usr/bin/env python3
"""
Fero Cross-Language Benchmark Runner.
Compares Fero, Rust, Go, C++, Node.js, and Java across CPU, memory,
concurrency, and I/O workloads, verifies identical checksum outputs, and writes
results/latest.json + results/history/<timestamp>.json + results/manifest.json.
"""

import argparse
import ctypes
import datetime
import json
import math
import os
import platform
import shutil
import statistics
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
BENCH_DIR = os.path.join(ROOT, "benchmarks")
RESULTS_DIR = os.path.join(ROOT, "results")
BUILD_DIR = os.path.join(ROOT, ".work", "build")

BENCHMARKS = [
    {"id": "fib_rec",       "name": "Fibonacci (Recursive)",    "category": "cpu",         "desc": "Recursive fib(42): call overhead and stack frames"},
    {"id": "primes_sieve",  "name": "Primes Sieve (50M)",       "category": "cpu",         "desc": "Sieve of Eratosthenes up to 50,000,000"},
    {"id": "mandelbrot",    "name": "Mandelbrot (2000×2000)",   "category": "cpu",         "desc": "2000×2000 Mandelbrot set, max_iter=100 (f64)"},
    {"id": "nbody",         "name": "N-Body (5M steps)",        "category": "cpu",         "desc": "5-body solar system gravitational simulation (f64 + sqrt)"},
    {"id": "matmul",        "name": "Matrix Multiply (512²)",   "category": "cpu",         "desc": "Dense 512×512 f64 matrix multiplication (ikj cache order)"},
    {"id": "str_words",     "name": "UTF-8 Word Frequency",     "category": "cpu",         "desc": "Split, lowercase, and count word frequencies across deterministic UTF-8 text"},
    {"id": "fmt_parse",     "name": "Number Format & Parse",    "category": "cpu",         "desc": "Format 300k integers & floats to text and parse them back"},
    {"id": "heap_dijkstra", "name": "Dijkstra Shortest Path",   "category": "cpu",         "desc": "Single-source shortest paths on a 50k-node, 250k-edge graph using a priority queue"},
    {"id": "sha256_hash",   "name": "SHA-256 (128 MiB)",        "category": "cpu",         "desc": "SHA-256 digest over 128 MiB of deterministic data"},
    {"id": "compress_zlib", "name": "Zlib Compress (8 MiB)",    "category": "cpu",         "desc": "Zlib (RFC 1950) default-level compress and decompress of an 8 MiB structured payload"},
    {"id": "regex_match",   "name": "Regex Log Scan",           "category": "cpu",         "desc": "Compile and match structured regex patterns across a deterministic log corpus"},
    {"id": "binary_trees",  "name": "Binary Trees (Depth 17)",  "category": "memory",      "desc": "Allocate, traverse, and drop/GC binary trees up to depth 17"},
    {"id": "sort_vec",      "name": "Sort 2M Integers",         "category": "memory",      "desc": "Generate and sort 2,000,000 deterministic 31-bit integers"},
    {"id": "sort_strings",  "name": "Sort 300k Strings",        "category": "memory",      "desc": "Generate and sort 300,000 heap-allocated strings"},
    {"id": "hashmap_ops",   "name": "HashMap (500k Ops)",       "category": "memory",      "desc": "500k inserts, 500k lookups, 250k deletes, 500k lookups"},
    {"id": "alloc_churn",   "name": "Allocation Churn",         "category": "memory",      "desc": "Steady live working set with 200k variable-size buffer allocations and drops"},
    {"id": "par_primes",    "name": "Parallel Primes (20M)",    "category": "concurrency", "desc": "8-thread prime counting up to 20,000,000"},
    {"id": "file_io",       "name": "Sequential File I/O",      "category": "io",          "desc": "Write & read 128 MiB in 64 KiB chunks with FNV-1a checksum"},
    {"id": "tcp_echo",      "name": "TCP Echo (20k RTT)",       "category": "io",          "desc": "20,000 loopback TCP 64-byte echo round-trips (TCP_NODELAY; async runtime: Fero/Tokio/Go/Node/Java VT)"},
    {"id": "http_bench",    "name": "HTTP/1.1 Keep-Alive",      "category": "io",          "desc": "8 concurrent workers × 500 HTTP/1.1 GET /ping requests (4,000 total; async runtime: Fero/Tokio/Go/Node/Java VT)"},
]

LANG_ORDER = ["fero", "rust", "go", "cpp", "node", "java"]
LANG_LABELS = {
    "fero": "Fero",
    "rust": "Rust",
    "go": "Go",
    "cpp": "C++",
    "node": "Node.js",
    "java": "Java",
}

IS_WIN = platform.system() == "Windows"
EXE = ".exe" if IS_WIN else ""

# --- Peak RSS measurement on Windows via GetProcessMemoryInfo ----------------
if IS_WIN:
    class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
        _fields_ = [
            ("cb", ctypes.c_uint32),
            ("PageFaultCount", ctypes.c_uint32),
            ("PeakWorkingSetSize", ctypes.c_size_t),
            ("WorkingSetSize", ctypes.c_size_t),
            ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
            ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
            ("PagefileUsage", ctypes.c_size_t),
            ("PeakPagefileUsage", ctypes.c_size_t),
        ]
    _psapi = ctypes.WinDLL("psapi")
    _psapi.GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.POINTER(PROCESS_MEMORY_COUNTERS), ctypes.c_uint32]
    _psapi.GetProcessMemoryInfo.restype = ctypes.c_int

def run_timed(cmd, cwd=None, env=None):
    t0 = time.perf_counter()
    p = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    rss_mb = None
    if IS_WIN:
        stdout, stderr = p.communicate()
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        try:
            pmc = PROCESS_MEMORY_COUNTERS()
            pmc.cb = ctypes.sizeof(pmc)
            if _psapi.GetProcessMemoryInfo(int(p._handle), ctypes.byref(pmc), pmc.cb):
                rss_mb = pmc.PeakWorkingSetSize / (1024.0 * 1024.0)
        except Exception:
            pass
        rc = p.returncode
    else:
        stdout = p.stdout.read() if p.stdout else b""
        stderr = p.stderr.read() if p.stderr else b""
        _, status, ru = os.wait4(p.pid, 0)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        p.returncode = os.waitstatus_to_exitcode(status)
        rc = p.returncode
        if ru.ru_maxrss > 0:
            rss_mb = ru.ru_maxrss / (1024.0 * 1024.0) if platform.system() == "Darwin" else ru.ru_maxrss / 1024.0
    if rc != 0:
        raise RuntimeError(f"Run failed ({rc}): {' '.join(cmd)}\n{stderr.decode('utf-8', 'replace')}")
    return elapsed_ms, rss_mb, stdout.decode("utf-8", "replace").strip()

def load_msvc_env(base_env):
    """If running on Windows with Visual Studio installed, capture vcvars64.bat environment."""
    if not IS_WIN:
        return base_env
    if base_env.get("INCLUDE") and base_env.get("LIB") and shutil.which("cl", path=base_env.get("PATH")):
        return base_env
    candidates = []
    vswhere = os.path.join(
        os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
        "Microsoft Visual Studio", "Installer", "vswhere.exe",
    )
    if os.path.isfile(vswhere):
        try:
            inst = subprocess.check_output(
                [vswhere, "-latest", "-products", "*", "-requires", "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath"],
                text=True, stderr=subprocess.DEVNULL,
            ).strip()
            if inst:
                candidates.append(os.path.join(inst, "VC", "Auxiliary", "Build", "vcvars64.bat"))
        except Exception:
            pass
    for ed in ("Enterprise", "Professional", "Community", "BuildTools"):
        candidates.append(rf"C:\Program Files\Microsoft Visual Studio\2022\{ed}\VC\Auxiliary\Build\vcvars64.bat")
    for bat in candidates:
        if os.path.isfile(bat):
            try:
                out = subprocess.check_output(
                    f'cmd /c ""{bat}" >nul && set"',
                    shell=True, text=True, stderr=subprocess.DEVNULL,
                )
                merged = base_env.copy()
                for line in out.splitlines():
                    if "=" in line:
                        k, v = line.split("=", 1)
                        merged[k] = v
                return merged
            except Exception:
                pass
    return base_env

def detect_machine():
    """Collect detailed host hardware and OS configuration for reproducibility."""
    m = {
        "cpu": platform.processor() or platform.machine(),
        "arch": platform.machine(),
        "physical_cores": None,
        "logical_cores": os.cpu_count() or 1,
        "cpu_base_mhz": None,
        "l2_cache_kb": None,
        "l3_cache_kb": None,
        "ram_gb": None,
        "os": f"{platform.system()} {platform.release()}",
        "os_version": platform.version(),
        "kernel": platform.platform(),
    }
    if IS_WIN:
        try:
            ps = (
                "$p = Get-CimInstance Win32_Processor | Select-Object -First 1; "
                "$cs = Get-CimInstance Win32_ComputerSystem | Select-Object -First 1; "
                "$os = Get-CimInstance Win32_OperatingSystem | Select-Object -First 1; "
                "@{ cpu=$p.Name; physical_cores=$p.NumberOfCores; logical_cores=$p.NumberOfLogicalProcessors; "
                "cpu_base_mhz=$p.MaxClockSpeed; l2_cache_kb=$p.L2CacheSize; l3_cache_kb=$p.L3CacheSize; "
                "ram_gb=[math]::Round($cs.TotalPhysicalMemory / 1GB, 1); "
                "os_version=$os.Version; os_build=$os.BuildNumber } | ConvertTo-Json -Compress"
            )
            out = subprocess.check_output(["pwsh", "-NoProfile", "-Command", ps], text=True, stderr=subprocess.DEVNULL).strip()
            info = json.loads(out)
            if info.get("cpu"):
                m["cpu"] = str(info["cpu"]).strip()
            for k in ("physical_cores", "logical_cores", "cpu_base_mhz", "l2_cache_kb", "l3_cache_kb", "ram_gb"):
                if info.get(k) is not None:
                    m[k] = info[k]
            if info.get("os_version"):
                m["os_version"] = str(info["os_version"])
            if info.get("os_build"):
                m["os"] = f"Windows {platform.release()} (Build {info['os_build']})"
        except Exception:
            pass
    elif platform.system() == "Linux":
        try:
            with open("/proc/cpuinfo", "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if line.startswith("model name") and ":" in line:
                        m["cpu"] = line.split(":", 1)[1].strip()
                        break
        except Exception:
            pass
        try:
            with open("/proc/meminfo", "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if line.startswith("MemTotal:"):
                        kb = int(line.split()[1])
                        m["ram_gb"] = round(kb / (1024 * 1024), 1)
                        break
        except Exception:
            pass
    elif platform.system() == "Darwin":
        def sysctl(key):
            try:
                return subprocess.check_output(["sysctl", "-n", key], text=True, stderr=subprocess.DEVNULL).strip()
            except Exception:
                return ""
        cpu = sysctl("machdep.cpu.brand_string")
        if cpu:
            m["cpu"] = cpu
        pc = sysctl("hw.physicalcpu")
        if pc.isdigit():
            m["physical_cores"] = int(pc)
        mem = sysctl("hw.memsize")
        if mem.isdigit():
            m["ram_gb"] = round(int(mem) / (1024 ** 3), 1)
    return m

def first_line(cmd, env=None, prefer_stderr=False, require_ok=False):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, env=env)
        if require_ok and r.returncode != 0:
            return ""
        raw = (r.stderr or r.stdout) if prefer_stderr else (r.stdout or r.stderr)
        s = raw.strip().splitlines()
        return s[0].strip() if s else ""
    except Exception:
        return ""

def detect_cpp_compiler(env):
    path = env.get("PATH")
    if IS_WIN:
        cl = shutil.which("cl", path=path)
        if cl:
            return cl
    for c in ("clang++", "g++"):
        p = shutil.which(c, path=path)
        if p:
            return p
    return None

def is_msvc(cpp_cc):
    return bool(cpp_cc) and os.path.basename(cpp_cc).lower() in ("cl", "cl.exe")

def detect_versions(fero_bin, cpp_cc, env):
    vers = {}
    fv = first_line([fero_bin, "--version"], env=env, require_ok=True)
    if fv.lower().startswith("fero"):
        fv = "Fero" + fv[4:]
    vers["fero"] = fv or "Fero (dev)"
    vers["rust"] = first_line(["rustc", "--version"], env=env)
    vers["go"] = first_line(["go", "version"], env=env)
    if is_msvc(cpp_cc):
        vers["cpp"] = first_line([cpp_cc], env=env, prefer_stderr=True) or "MSVC cl"
    elif cpp_cc:
        vers["cpp"] = first_line([cpp_cc, "--version"], env=env)
    vers["node"] = "Node.js " + first_line(["node", "--version"], env=env)
    vers["java"] = first_line(["java", "-version"], env=env, prefer_stderr=True)
    return vers

def prepare_fero_std_cache(fero_bin, env):
    """Build a clean FERO_CACHE containing ONLY precompiled `std` (matching Rust/C++/Java prebuilt stdlib)."""
    base = os.path.join(ROOT, ".work", "fero-std-cache")
    if os.path.exists(base):
        shutil.rmtree(base, ignore_errors=True)
    os.makedirs(base, exist_ok=True)
    probe_dir = os.path.join(ROOT, ".work", "fero-probe")
    os.makedirs(probe_dir, exist_ok=True)
    probe_src = os.path.join(probe_dir, "main.fr")
    probe_out = os.path.join(probe_dir, f"probe{EXE}")
    with open(probe_src, "w", encoding="utf-8", newline="\n") as f:
        f.write("fn main() {}\n")
    e = env.copy()
    e["FERO_CACHE"] = base
    r = subprocess.run([fero_bin, "build", "-o", probe_out, probe_src], cwd=probe_dir, env=e, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"fero std warmup failed:\n{r.stdout}\n{r.stderr}")
    # Keep only precompiled std library artifacts (.lib/.feroh); remove program output cache entries.
    for name in os.listdir(base):
        p = os.path.join(base, name)
        if os.path.isfile(p) and not (name.endswith(".lib") or name.endswith(".feroh")):
            os.remove(p)
        elif os.path.isdir(p):
            shutil.rmtree(p, ignore_errors=True)
    shutil.rmtree(probe_dir, ignore_errors=True)
    return base


def prepare_go_std_cache(env):
    """Build a clean GOCACHE containing ONLY precompiled Go stdlib packages used by the suite."""
    base = os.path.join(ROOT, ".work", "go-std-cache")
    if os.path.exists(base):
        shutil.rmtree(base, ignore_errors=True)
    os.makedirs(base, exist_ok=True)
    probe_dir = os.path.join(ROOT, ".work", "go-probe")
    os.makedirs(probe_dir, exist_ok=True)
    probe_src = os.path.join(probe_dir, "main.go")
    probe_out = os.path.join(probe_dir, f"probe{EXE}")
    with open(probe_src, "w", encoding="utf-8", newline="\n") as f:
        f.write(
            'package main\n'
            'import (\n'
            '\t_ "bufio"\n\t_ "bytes"\n\t_ "container/heap"\n\t_ "crypto/sha256"\n'
            '\t_ "encoding/binary"\n\t_ "encoding/hex"\n\t_ "fmt"\n\t_ "io"\n'
            '\t_ "math"\n\t_ "net"\n\t_ "net/http"\n\t_ "os"\n\t_ "regexp"\n'
            '\t_ "runtime"\n\t_ "sort"\n\t_ "strconv"\n\t_ "strings"\n\t_ "sync"\n'
            '\t_ "sync/atomic"\n\t_ "time"\n'
            ')\n'
            'func main() {}\n'
        )
    e = env.copy()
    e["GOCACHE"] = base
    r = subprocess.run(["go", "build", "-o", probe_out, probe_src], cwd=probe_dir, env=e, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"go std warmup failed:\n{r.stdout}\n{r.stderr}")
    shutil.rmtree(probe_dir, ignore_errors=True)
    return base


def compile_lang(bench_id, lang, fero_bin, cpp_cc, env, fero_std_cache=None, go_std_cache=None):
    src_dir = os.path.join(BENCH_DIR, bench_id)
    out_dir = os.path.join(BUILD_DIR, bench_id, lang)
    if os.path.exists(out_dir):
        shutil.rmtree(out_dir, ignore_errors=True)
    os.makedirs(out_dir, exist_ok=True)

    if lang == "fero":
        fero_toml = os.path.join(src_dir, "fero.toml")
        out_bin = os.path.join(out_dir, f"bench{EXE}")
        # If this benchmark uses external registry crates, prefetch sources into FERO_PKG
        # outside compile timing using a throwaway cache (mirrors `cargo fetch` for Rust).
        if os.path.isfile(fero_toml):
            prefetch_cache = os.path.join(out_dir, "fero-prefetch-cache")
            prefetch_bin = os.path.join(out_dir, f"prefetch{EXE}")
            if fero_std_cache and os.path.isdir(fero_std_cache):
                shutil.copytree(fero_std_cache, prefetch_cache)
            else:
                os.makedirs(prefetch_cache, exist_ok=True)
            ep = env.copy()
            ep["FERO_CACHE"] = prefetch_cache
            subprocess.run([fero_bin, "build", "-o", prefetch_bin], cwd=src_dir, env=ep, capture_output=True, text=True)
            shutil.rmtree(prefetch_cache, ignore_errors=True)
            if os.path.exists(prefetch_bin):
                os.remove(prefetch_bin)

        # Fresh per-benchmark FERO_CACHE with only precompiled std (zero user/third-party crate cache).
        bench_cache = os.path.join(out_dir, "fero-cache")
        if fero_std_cache and os.path.isdir(fero_std_cache):
            shutil.copytree(fero_std_cache, bench_cache)
        else:
            os.makedirs(bench_cache, exist_ok=True)
        e = env.copy()
        e["FERO_CACHE"] = bench_cache
        t0 = time.perf_counter()
        if os.path.isfile(fero_toml):
            r = subprocess.run([fero_bin, "build", "-o", out_bin], cwd=src_dir, env=e, capture_output=True, text=True)
        else:
            src = os.path.join(src_dir, "main.fr")
            r = subprocess.run([fero_bin, "build", "-o", out_bin, src], cwd=src_dir, env=e, capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError(f"fero build failed ({bench_id}):\n{r.stdout}\n{r.stderr}")
        compile_ms = (time.perf_counter() - t0) * 1000.0
        size_kb = os.path.getsize(out_bin) / 1024.0
        return [out_bin], compile_ms, size_kb

    if lang == "rust":
        cargo_toml = os.path.join(src_dir, "Cargo.toml")
        out_bin = os.path.join(out_dir, f"bench{EXE}")
        if os.path.isfile(cargo_toml):
            # Prefetch crate sources outside compile timing; compile into a fresh per-benchmark target dir.
            subprocess.run(
                ["cargo", "fetch", "--manifest-path", cargo_toml],
                env=env, capture_output=True, text=True,
            )
            target_dir = os.path.join(out_dir, "cargo-target")
            t0 = time.perf_counter()
            r = subprocess.run(
                ["cargo", "build", "--release", "--offline", "--manifest-path", cargo_toml, "--target-dir", target_dir],
                env=env, capture_output=True, text=True,
            )
            if r.returncode != 0:
                raise RuntimeError(f"cargo build failed ({bench_id}):\n{r.stdout}\n{r.stderr}")
            compile_ms = (time.perf_counter() - t0) * 1000.0
            built = os.path.join(target_dir, "release", f"bench{EXE}")
            shutil.copy2(built, out_bin)
        else:
            src = os.path.join(src_dir, "main.rs")
            t0 = time.perf_counter()
            r = subprocess.run(["rustc", "-C", "opt-level=3", "-o", out_bin, src], capture_output=True, text=True)
            if r.returncode != 0:
                raise RuntimeError(f"rustc failed ({bench_id}):\n{r.stderr}")
            compile_ms = (time.perf_counter() - t0) * 1000.0
        size_kb = os.path.getsize(out_bin) / 1024.0
        return [out_bin], compile_ms, size_kb

    if lang == "go":
        src = os.path.join(src_dir, "main.go")
        out_bin = os.path.join(out_dir, f"bench{EXE}")
        bench_gocache = os.path.join(out_dir, "go-cache")
        if go_std_cache and os.path.isdir(go_std_cache):
            shutil.copytree(go_std_cache, bench_gocache)
        else:
            os.makedirs(bench_gocache, exist_ok=True)
        e = env.copy()
        e["GOCACHE"] = bench_gocache
        t0 = time.perf_counter()
        r = subprocess.run(["go", "build", "-o", out_bin, src], cwd=src_dir, env=e, capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError(f"go build failed ({bench_id}):\n{r.stderr}")
        compile_ms = (time.perf_counter() - t0) * 1000.0
        size_kb = os.path.getsize(out_bin) / 1024.0
        return [out_bin], compile_ms, size_kb

    if lang == "cpp":
        src = os.path.join(src_dir, "main.cpp")
        out_bin = os.path.join(out_dir, f"bench{EXE}")
        extra_c = []
        miniz_c = os.path.join(src_dir, "third_party", "miniz.c")
        if os.path.isfile(miniz_c):
            extra_c.append(miniz_c)
        t0 = time.perf_counter()
        if is_msvc(cpp_cc):
            cmd = [cpp_cc, "/nologo", "/O2", "/EHsc", "/std:c++20", f"/Fe:{out_bin}", f"/Fo:{out_dir}\\", src] + extra_c
            r = subprocess.run(cmd, env=env, capture_output=True, text=True)
        else:
            if extra_c:
                # Compile C sources with matching C compiler, then link with C++ compiler
                c_cc = "clang" if "clang" in os.path.basename(cpp_cc) else "gcc"
                objs = []
                for idx_c, cf in enumerate(extra_c):
                    obj = os.path.join(out_dir, f"extra_{idx_c}.o")
                    rc_c = subprocess.run([c_cc, "-O3", "-c", cf, "-o", obj], env=env, capture_output=True, text=True)
                    if rc_c.returncode != 0:
                        raise RuntimeError(f"C compile failed ({bench_id}):\n{rc_c.stdout}\n{rc_c.stderr}")
                    objs.append(obj)
                cmd = [cpp_cc, "-O3", "-std=c++20", "-pthread", src] + objs + ["-o", out_bin]
            else:
                cmd = [cpp_cc, "-O3", "-std=c++20", "-pthread", "-o", out_bin, src]
            if bench_id == "sha256_hash":
                cmd.append("-lcrypto")
            r = subprocess.run(cmd, env=env, capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError(f"C++ compile failed ({bench_id}):\n{r.stdout}\n{r.stderr}")
        compile_ms = (time.perf_counter() - t0) * 1000.0
        size_kb = os.path.getsize(out_bin) / 1024.0
        return [out_bin], compile_ms, size_kb

    if lang == "node":
        src = os.path.join(src_dir, "main.mjs")
        return ["node", src], 0.0, os.path.getsize(src) / 1024.0

    if lang == "java":
        src = os.path.join(src_dir, "Main.java")
        t0 = time.perf_counter()
        r = subprocess.run(["javac", "-d", out_dir, src], capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError(f"javac failed ({bench_id}):\n{r.stderr}")
        compile_ms = (time.perf_counter() - t0) * 1000.0
        cls_size = sum(
            os.path.getsize(os.path.join(out_dir, f))
            for f in os.listdir(out_dir) if f.endswith(".class")
        ) / 1024.0
        return ["java", "-cp", out_dir, "Main"], compile_ms, cls_size

    raise ValueError(lang)

def parse_lock_versions(lock_path):
    """Parse [[package]] name/version pairs from Cargo.lock or fero.lock."""
    vers = {}
    if not os.path.isfile(lock_path):
        return vers
    cur_name = None
    with open(lock_path, "r", encoding="utf-8", errors="ignore") as f:
        for raw in f:
            line = raw.strip()
            if line == "[[package]]":
                cur_name = None
            elif line.startswith("name = "):
                cur_name = line.split("=", 1)[1].strip().strip('"')
            elif line.startswith("version = ") and cur_name:
                vers[cur_name] = line.split("=", 1)[1].strip().strip('"')
    return vers


def parse_direct_deps(toml_path):
    """Parse direct dependency names from [dependencies] in fero.toml or Cargo.toml."""
    deps = []
    if not os.path.isfile(toml_path):
        return deps
    in_deps = False
    with open(toml_path, "r", encoding="utf-8", errors="ignore") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("["):
                in_deps = (line == "[dependencies]")
                continue
            if in_deps and "=" in line:
                name = line.split("=", 1)[0].strip().strip('"')
                val = line.split("=", 1)[1].strip()
                ver = val.strip('"') if val.startswith('"') else ""
                deps.append((name, ver))
    return deps


def detect_libraries(selected_benches, cpp_cc):
    """Collect third-party libraries and resolved versions used per language."""
    libs = {l: [] for l in LANG_ORDER}
    # Map (lang, lib_label) -> list of bench IDs
    grouped = {l: {} for l in LANG_ORDER}

    def add_lib(lang, label, bench_id):
        grouped[lang].setdefault(label, []).append(bench_id)

    for b in selected_benches:
        bid = b["id"]
        sdir = os.path.join(BENCH_DIR, bid)

        # Fero direct dependencies from fero.toml + resolved version from fero.lock
        ftoml = os.path.join(sdir, "fero.toml")
        if os.path.isfile(ftoml):
            flock = parse_lock_versions(os.path.join(sdir, "fero.lock"))
            for name, req in parse_direct_deps(ftoml):
                ver = flock.get(name, req)
                add_lib("fero", f"{name} {ver}".strip(), bid)

        # Rust direct dependencies from Cargo.toml + resolved version from Cargo.lock
        ctoml = os.path.join(sdir, "Cargo.toml")
        if os.path.isfile(ctoml):
            clock = parse_lock_versions(os.path.join(sdir, "Cargo.lock"))
            for name, req in parse_direct_deps(ctoml):
                ver = clock.get(name, req)
                add_lib("rust", f"{name} {ver}".strip(), bid)

        # C++ third-party / OS crypto & compression libraries
        if bid == "sha256_hash":
            add_lib("cpp", "Windows BCrypt (bcrypt.lib)" if is_msvc(cpp_cc) else "OpenSSL libcrypto (-lcrypto)", bid)
        elif bid == "compress_zlib":
            add_lib("cpp", "miniz 3.0.2", bid)

    for l in LANG_ORDER:
        entries = []
        for label, bids in sorted(grouped[l].items()):
            entries.append({"lib": label, "benchmarks": bids})
        libs[l] = entries
    return libs


def main():
    ap = argparse.ArgumentParser(description="Run Fero cross-language benchmarks")
    ap.add_argument("--fero", default=os.environ.get("FERO_BIN", "fero"), help="Path to fero binary")
    ap.add_argument("--fero-std", default=os.environ.get("FERO_STD", ""), help="Optional FERO_STD path")
    ap.add_argument("--langs", default=",".join(LANG_ORDER), help=argparse.SUPPRESS)
    ap.add_argument("--benches", default="", help=argparse.SUPPRESS)
    ap.add_argument("--runs", type=int, default=5, help=argparse.SUPPRESS)
    ap.add_argument("--no-save", action="store_true", help=argparse.SUPPRESS)
    args = ap.parse_args()

    is_canonical = (
        not args.no_save
        and not args.benches
        and [l.strip() for l in args.langs.split(",") if l.strip()] == LANG_ORDER
        and args.runs == 5
    )

    env = load_msvc_env(os.environ.copy())
    if args.fero_std:
        env["FERO_STD"] = args.fero_std

    langs = [l.strip() for l in args.langs.split(",") if l.strip()]
    want_benches = set(b.strip() for b in args.benches.split(",") if b.strip()) if args.benches else None
    selected = [b for b in BENCHMARKS if not want_benches or b["id"] in want_benches]

    cpp_cc = detect_cpp_compiler(env)
    versions = detect_versions(args.fero, cpp_cc, env)
    machine = detect_machine()
    if os.path.exists(BUILD_DIR):
        shutil.rmtree(BUILD_DIR, ignore_errors=True)
    os.makedirs(BUILD_DIR, exist_ok=True)
    os.makedirs(os.path.join(RESULTS_DIR, "history"), exist_ok=True)

    # Pre-warm stdlib-only caches for Fero and Go (matching Rust/C++/Java prebuilt stdlibs),
    # while ensuring every benchmark source and third-party dependency compiles 100% cold.
    fero_std_cache = prepare_fero_std_cache(args.fero, env) if "fero" in langs else None
    go_std_cache = prepare_go_std_cache(env) if "go" in langs else None

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    meta = {
        "timestamp": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "machine": machine,
        "os": f"{machine['os']} ({machine['arch']})",
        "cpu": machine["cpu"],
        "cores": machine["logical_cores"],
        "ram_gb": machine["ram_gb"],
        "runs": args.runs,
        "warmup": 1,
        "languages": {
            l: {
                "label": LANG_LABELS[l],
                "version": versions.get(l, ""),
                "flags": {
                    "fero": "fero build",
                    "rust": "rustc -C opt-level=3",
                    "go": "go build",
                    "cpp": "cl /O2 /std:c++20" if is_msvc(cpp_cc) else f"{os.path.basename(cpp_cc or 'c++')} -O3 -std=c++20",
                    "node": "node (V8 JIT)",
                    "java": "javac + java (HotSpot)",
                }[l],
            }
            for l in langs
        },
    }

    core_str = f"{machine['physical_cores']}C/{machine['logical_cores']}T" if machine.get("physical_cores") else f"{machine['logical_cores']}T"
    print(f"Machine : {machine['cpu']} ({core_str}, {machine['ram_gb']} GB RAM) | {meta['os']}")
    for l in langs:
        print(f"  {LANG_LABELS[l]:7s}: {meta['languages'][l]['version']}")
    print()

    bench_results = []
    for b in selected:
        bid = b["id"]
        print(f"=== {b['name']} ({bid}) [{b['category']}] ===", flush=True)
        entry = {
            "id": bid,
            "name": b["name"],
            "category": b["category"],
            "description": b["desc"],
            "checksum": None,
            "results": {},
        }
        expected_out = None
        for lang in langs:
            try:
                run_cmd, compile_ms, binary_kb = compile_lang(
                    bid, lang, args.fero, cpp_cc, env,
                    fero_std_cache=fero_std_cache, go_std_cache=go_std_cache,
                )
                # 1 warmup run + checksum verification
                _, _, warm_out = run_timed(run_cmd, env=env)
                if expected_out is None:
                    expected_out = warm_out
                    entry["checksum"] = warm_out
                elif warm_out != expected_out:
                    raise RuntimeError(f"Checksum mismatch for {bid}/{lang}: got '{warm_out}', expected '{expected_out}'")

                times = []
                rss_vals = []
                for _ in range(args.runs):
                    ms, rss, out = run_timed(run_cmd, env=env)
                    if out != expected_out:
                        raise RuntimeError(f"Run checksum mismatch for {bid}/{lang}: got '{out}', expected '{expected_out}'")
                    times.append(ms)
                    if rss is not None:
                        rss_vals.append(rss)

                med = statistics.median(times)
                mean = statistics.mean(times)
                sd = statistics.stdev(times) if len(times) > 1 else 0.0
                entry["results"][lang] = {
                    "median_ms": round(med, 2),
                    "mean_ms": round(mean, 2),
                    "min_ms": round(min(times), 2),
                    "max_ms": round(max(times), 2),
                    "stddev_ms": round(sd, 2),
                    "runs_ms": [round(x, 2) for x in times],
                    "peak_rss_mb": round(statistics.median(rss_vals), 2) if rss_vals else None,
                    "compile_ms": round(compile_ms, 1),
                    "binary_kb": round(binary_kb, 1),
                }
                print(
                    f"  {LANG_LABELS[lang]:7s}: {med:8.2f} ms (±{sd:5.2f}) | "
                    f"RSS {entry['results'][lang]['peak_rss_mb'] or 0:6.1f} MB | "
                    f"compile {compile_ms:6.0f} ms | bin {binary_kb:7.1f} KB",
                    flush=True,
                )
            except Exception as e:
                print(f"  {LANG_LABELS[lang]:7s}: ERROR: {e}", flush=True)
                entry["results"][lang] = {"error": str(e)}
        bench_results.append(entry)
        print(flush=True)

    # Compute geometric mean ratio relative to Fero (other_ms / fero_ms; >1 means Fero is faster)
    # Record resolved third-party libraries (after builds have generated/updated lockfiles).
    detected_libs = detect_libraries(selected, cpp_cc)
    for l in langs:
        meta["languages"][l]["libraries"] = detected_libs.get(l, [])

    summary = {}
    for lang in langs:
        ratios = []
        by_cat = {}
        for br in bench_results:
            fr = br["results"].get("fero", {})
            lr = br["results"].get(lang, {})
            if "median_ms" in fr and "median_ms" in lr and fr["median_ms"] > 0 and lr["median_ms"] > 0:
                ratio = lr["median_ms"] / fr["median_ms"]
                ratios.append(ratio)
                by_cat.setdefault(br["category"], []).append(ratio)
        def geomean(xs):
            return round(math.exp(sum(math.log(x) for x in xs) / len(xs)), 3) if xs else None
        summary[lang] = {
            "geomean_vs_fero": geomean(ratios),
            "by_category_vs_fero": {k: geomean(v) for k, v in by_cat.items()},
        }

    report = {
        "schema_version": 1,
        "meta": meta,
        "summary": summary,
        "benchmarks": bench_results,
    }

    if not is_canonical:
        print("Non-canonical run (subset or custom run count): skipping results/ write.")
        return

    latest_path = os.path.join(RESULTS_DIR, "latest.json")
    hist_name = now_utc.strftime("%Y%m%d-%H%M%S") + ".json"
    hist_path = os.path.join(RESULTS_DIR, "history", hist_name)
    for p in (latest_path, hist_path):
        with open(p, "w", encoding="utf-8", newline="\n") as f:
            json.dump(report, f, indent=2)
            f.write("\n")

    # Update manifest.json listing all history snapshots with filter metadata
    manifest_path = os.path.join(RESULTS_DIR, "manifest.json")
    hist_dir = os.path.join(RESULTS_DIR, "history")
    hist_files = sorted(
        [f for f in os.listdir(hist_dir) if f.endswith(".json")],
        reverse=True,
    )
    runs_meta = []
    for fn in hist_files:
        fp = os.path.join(hist_dir, fn)
        try:
            with open(fp, "r", encoding="utf-8") as hf:
                hdata = json.load(hf)
            hm = hdata.get("meta", {})
            mach = hm.get("machine", {})
            fv = (hm.get("languages", {}).get("fero", {}) or {}).get("version") or "unknown"
            os_name = mach.get("os") or hm.get("os") or "Unknown"
            arch = mach.get("arch") or ""
            plat = f"{os_name} ({arch})" if arch and arch not in os_name else os_name
            runs_meta.append({
                "file": f"history/{fn}",
                "timestamp": hm.get("timestamp", ""),
                "fero_version": fv,
                "platform": plat,
                "os": hm.get("os", plat),
                "arch": arch,
                "cpu": mach.get("cpu") or hm.get("cpu") or "",
                "runs": hm.get("runs"),
            })
        except Exception:
            runs_meta.append({"file": f"history/{fn}", "timestamp": "", "fero_version": "unknown", "platform": "Unknown"})
    manifest = {
        "latest": "latest.json",
        "history": [f"history/{fn}" for fn in hist_files],
        "runs": runs_meta,
    }
    with open(manifest_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(f"Wrote {latest_path} and {hist_path}")

if __name__ == "__main__":
    main()
