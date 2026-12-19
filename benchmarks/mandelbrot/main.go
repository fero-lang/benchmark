package main
import "fmt"
// Explicit float64() conversions force each product to be rounded, which the
// Go spec says prevents fusing it into an FMA (Go fuses x*y+z on arm64). This
// keeps results bit-identical to the other languages' IEEE mul-then-add.
func main() {
    const size = 2000
    const maxIter = 100
    inv := 1.0 / float64(size)
    var total int64
    for y := 0; y < size; y++ {
        ci := float64(float64(y)*3.0*inv) - 1.5
        for x := 0; x < size; x++ {
            cr := float64(float64(x)*3.0*inv) - 2.0
            zr, zi := 0.0, 0.0
            var iter int64
            for iter < maxIter {
                zr2 := float64(zr * zr)
                zi2 := float64(zi * zi)
                if zr2+zi2 > 4.0 { break }
                zi = float64(2.0*zr*zi) + ci
                zr = zr2 - zi2 + cr
                iter++
            }
            total += iter
        }
    }
    fmt.Println(total)
}
