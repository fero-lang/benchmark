package main
import "fmt"
func main() {
    const n = 50000000
    isPrime := make([]byte, n+1)
    for i := 2; i <= n; i++ { isPrime[i] = 1 }
    for p := 2; p*p <= n; p++ {
        if isPrime[p] == 1 {
            for m := p * p; m <= n; m += p {
                isPrime[m] = 0
            }
        }
    }
    count := 0
    for i := 2; i <= n; i++ {
        count += int(isPrime[i])
    }
    fmt.Println(count)
}
