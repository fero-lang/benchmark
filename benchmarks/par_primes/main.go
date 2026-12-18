package main
import ("fmt"; "sync")
func isPrime(n uint64) bool {
    if n < 2 { return false }
    if n < 4 { return true }
    if n%2 == 0 || n%3 == 0 { return false }
    for i := uint64(5); i*i <= n; i += 6 {
        if n%i == 0 || n%(i+2) == 0 { return false }
    }
    return true
}
func main() {
    const limit uint64 = 20000000
    const threads uint64 = 8
    chunk := (limit + threads - 1) / threads
    results := make([]uint64, threads)
    var wg sync.WaitGroup
    for t := uint64(0); t < threads; t++ {
        wg.Add(1)
        go func(idx uint64) {
            defer wg.Done()
            lo := idx * chunk
            hi := (idx + 1) * chunk
            if hi > limit { hi = limit }
            var c uint64
            for n := lo; n < hi; n++ {
                if isPrime(n) { c++ }
            }
            results[idx] = c
        }(t)
    }
    wg.Wait()
    var total uint64
    for _, c := range results { total += c }
    fmt.Println(total)
}
