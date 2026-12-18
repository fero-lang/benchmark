package main
import "fmt"
type Node struct { l, r *Node }
func makeTree(d int) *Node {
    if d == 0 { return &Node{} }
    return &Node{makeTree(d - 1), makeTree(d - 1)}
}
func checkTree(n *Node) int64 {
    if n.l == nil { return 1 }
    return 1 + checkTree(n.l) + checkTree(n.r)
}
func main() {
    const minD, maxD = 4, 17
    sum := checkTree(makeTree(maxD + 1))
    longLived := makeTree(maxD)
    for d := minD; d <= maxD; d += 2 {
        iters := 1 << (maxD - d + minD)
        var chk int64
        for i := 0; i < iters; i++ { chk += checkTree(makeTree(d)) }
        sum += chk
    }
    sum += checkTree(longLived)
    fmt.Println(sum)
}
