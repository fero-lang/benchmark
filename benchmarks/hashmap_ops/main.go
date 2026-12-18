package main
import "fmt"
func main() {
    const n int64 = 500000
    m := make(map[int64]int64)
    for i := int64(0); i < n; i++ {
        k := (i * 2654435761) & 0x7fffffff
        m[k] = i
    }
    var sum int64
    for i := int64(0); i < n; i++ {
        k := (i * 2654435761) & 0x7fffffff
        if v, ok := m[k]; ok { sum += v }
    }
    for i := int64(0); i < n; i += 2 {
        k := (i * 2654435761) & 0x7fffffff
        delete(m, k)
    }
    for i := int64(0); i < n; i++ {
        k := (i * 2654435761) & 0x7fffffff
        if v, ok := m[k]; ok { sum += v }
    }
    fmt.Println(sum)
}
