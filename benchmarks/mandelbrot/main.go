package main
import "fmt"
func main() {
    const size = 2000
    const maxIter = 100
    inv := 1.0 / float64(size)
    var total int64
    for y := 0; y < size; y++ {
        ci := float64(y)*3.0*inv - 1.5
        for x := 0; x < size; x++ {
            cr := float64(x)*3.0*inv - 2.0
            zr, zi := 0.0, 0.0
            var iter int64
            for iter < maxIter {
                zr2 := zr * zr
                zi2 := zi * zi
                if zr2+zi2 > 4.0 { break }
                zi = 2.0*zr*zi + ci
                zr = zr2 - zi2 + cr
                iter++
            }
            total += iter
        }
    }
    fmt.Println(total)
}
