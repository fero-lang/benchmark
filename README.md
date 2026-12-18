# Fero Benchmarks

Cross-language performance benchmark suite comparing **Fero**, **Rust**, **Go**, **C++**, **Node.js**, and **Java** across CPU-bound, memory/data-structure, concurrency, and I/O-intensive workloads.

Interactive benchmark report (powered directly by `results/latest.json`):
**https://fero-lang.github.io/benchmark/**

## Scenarios

### CPU Compute
- **`fib_rec`** — Recursive Fibonacci (`fib(42)`): function call overhead and stack recursion.
- **`primes_sieve`** — Sieve of Eratosthenes up to `50,000,000`: tight integer loops and memory bandwidth.
- **`mandelbrot`** — Mandelbrot set (`2000×2000`, `max_iter = 100`): floating-point inner loops.
- **`nbody`** — 5-body gravitational N-body simulation (`5,000,000` steps): FP arithmetic & `sqrt`.
- **`matmul`** — Dense `512×512` `f64` matrix multiplication: nested loops & cache locality.

### Memory & Data Structures
- **`binary_trees`** — Allocate, check, and free binary trees up to depth `18`: allocator / GC throughput.
- **`sort_vec`** — Generate and sort `2,000,000` pseudo-random `u64` integers.
- **`hashmap_ops`** — `1,000,000` HashMap inserts, `1,000,000` lookups, and `500,000` deletes.

### Concurrency
- **`par_primes`** — Multi-threaded segmented prime counting up to `100,000,000` across all CPU cores.

### I/O Intensive
- **`file_io`** — Sequential write, read, and FNV-1a checksum of a `256 MiB` file in `64 KiB` chunks.
- **`tcp_echo`** — `20,000` loopback TCP echo round-trips (`64 B` payload).
- **`http_bench`** — `10,000` concurrent loopback HTTP/1.1 requests across `16` worker connections.

## Running Locally

```bash
python run.py
```

Options:
- `--fero /path/to/fero` — Path to the `fero` compiler binary (default `fero`)
- `--langs fero,rust,go,cpp,node,java` — Subset of languages to run
- `--benches fib_rec,primes_sieve,...` — Subset of benchmarks to run
- `--runs 5` — Number of timed runs per benchmark (default `5`, after `1` warmup run)

Results are written to `results/latest.json` (and archived under `results/history/`). Commit and push to `main` to automatically update the GitHub Pages dashboard.

## License

MIT
