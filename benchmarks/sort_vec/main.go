package main
import ("fmt"; "slices")
func main() {
    const n = 2000000
    a := make([]int32, n)
    var s uint32 = 123456789
    for i := 0; i < n; i++ {
        s = s*1664525 + 1013904223
        a[i] = int32(s & 0x7fffffff)
    }
    slices.Sort(a)
    fmt.Println(a[0] ^ a[n/2] ^ a[n-1])
}
