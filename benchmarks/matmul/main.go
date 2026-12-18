package main
import "fmt"
func main() {
    const n = 512
    a := make([]float64, n*n)
    b := make([]float64, n*n)
    c := make([]float64, n*n)
    for i := 0; i < n; i++ {
        for j := 0; j < n; j++ {
            a[i*n+j] = float64((i*31+j*17)%100) * 0.01
            b[i*n+j] = float64((i*13+j*29)%100) * 0.01
        }
    }
    for i := 0; i < n; i++ {
        ri := i * n
        for k := 0; k < n; k++ {
            aik := a[ri+k]
            rk := k * n
            for j := 0; j < n; j++ {
                c[ri+j] += aik * b[rk+j]
            }
        }
    }
    fmt.Printf("%.4f\n", c[256*n+256])
}
