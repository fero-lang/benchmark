# Fero Benchmarks

Cross-language performance benchmark suite comparing **Fero**, **Rust**, **Go**, **C++**, **Node.js**, and **Java** across CPU-bound, standard-library, memory/data-structure, concurrency, and I/O-intensive workloads.

Interactive benchmark report (powered directly by `results/latest.json`):
**https://fero-lang.github.io/benchmark/**

## Scenarios

### CPU Compute
- **`fib_rec`** — Recursive Fibonacci (`fib(42)`): function call overhead and stack recursion.
- **`primes_sieve`** — Sieve of Eratosthenes up to `50,000,000`: tight integer loops and memory bandwidth.
- **`mandelbrot`** — Mandelbrot set (`2000×2000`, `max_iter = 100`): floating-point inner loops.
- **`nbody`** — 5-body gravitational N-body simulation (`5,000,000` steps): FP arithmetic & `sqrt`.
- **`matmul`** — Dense `512×512` `f64` matrix multiplication: nested loops & cache locality.
- **`str_words`** — Split, lowercase, and count word frequencies across deterministic UTF-8 text (`HashMap<String, usize>`).
- **`fmt_parse`** — Format `300,000` integers & floating-point numbers to text and parse them back.
- **`heap_dijkstra`** — Single-source shortest paths on a `50,000`-node, `250,000`-edge sparse graph using a priority queue.
- **`sha256_hash`** — SHA-256 digest over `128 MiB` of deterministic data.
- **`compress_zlib`** — Zlib (RFC 1950) default-level compress and decompress of an `8 MiB` structured payload.
- **`regex_match`** — Compile and match structured regular expressions with capture groups across `30,000` log lines.

### Memory & Data Structures
- **`binary_trees`** — Allocate, traverse, and free/GC binary trees up to depth `17`.
- **`sort_vec`** — Generate and sort `2,000,000` deterministic 31-bit integers.
- **`sort_strings`** — Generate and sort `300,000` heap-allocated strings.
- **`hashmap_ops`** — `500,000` inserts, `500,000` lookups, `250,000` deletes, and `500,000` lookups.
- **`alloc_churn`** — Steady `~16 MiB` live working set with `200,000` variable-size buffer allocations and drops (RAII vs GC memory behavior).

### Concurrency
- **`par_primes`** — 8-thread prime counting up to `20,000,000`.

### I/O Intensive
- **`file_io`** — Sequential write, read, and FNV-1a checksum of a `128 MiB` file in `64 KiB` chunks.
- **`tcp_echo`** — `20,000` loopback TCP echo round-trips (`64 B` payload, `TCP_NODELAY`, async runtimes).
- **`http_bench`** — `8` concurrent workers × `500` HTTP/1.1 Keep-Alive `GET /ping` requests (`4,000` total, async runtimes).

### Incremental Compilation
- **`inc_cold`** — Cold build of a generated 5-crate, 520-function (~25k LOC) project from scratch (core stdlib prebuilt).
- **`inc_single_edit`** — Single-crate (~20k LOC, 20 files / 400 functions) 1-line edit inside a non-inline function body, rebuilt to executable with runtime checksum verification on every iteration.
- **`inc_early_cutoff`** — 5-crate (~25k LOC) 1-line edit inside an upstream root crate's non-inline function body (ABI unchanged), measuring cross-crate Early Cutoff + relinking.
- **`inc_abi_change`** — 5-crate (~25k LOC) edit changing a shared public struct's field layout in the root crate, forcing full downstream invalidation and rebuild.

## Running Locally

The benchmark runner is written in Fero (using `std::process::Command::output_with_usage`, `sysinfo`, `which`, `tempfile`, `toml`, `cli`, `chrono`, `json`, and `serde`):

```bash
fero run
```

The runner always executes the fixed canonical suite (all 6 languages, all 20 scenarios, `1` warmup + `5` timed runs with deterministic checksum verification and Peak RSS measurement) and writes results to `results/latest.json` and `results/history/`. Commit and push to `main` to automatically update the GitHub Pages dashboard.

Compile times measure **cold compilation of each benchmark and its dependencies** with an equal prebuilt core standard library baseline across all compiled languages: every benchmark builds in an isolated directory with zero user-code or third-party build-cache reuse (fresh per-benchmark `FERO_CACHE` containing only `std`, fresh per-benchmark Cargo `--target-dir` with offline source prefetch, fresh per-benchmark `GOCACHE` containing only Go's core stdlib matching Rust/Fero `std` — excluding `crypto/sha256`, `encoding/hex`, `regexp`, `compress/zlib`, and `net/http` — and clean output directories for C++ and Java).

To point to a specific `fero` binary instead of `fero` on `PATH`:

```bash
fero run -- --fero /path/to/fero
```

## License

MIT
