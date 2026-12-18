package main
import ("fmt"; "io"; "net"; "sync")
var req = []byte("GET /ping HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n")
var resp = []byte("HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok")
func handleConn(c net.Conn) {
    defer c.Close()
    if tc, ok := c.(*net.TCPConn); ok { tc.SetNoDelay(true) }
    buf := make([]byte, 256)
    filled := 0
    for {
        n, err := c.Read(buf[filled:])
        if n > 0 {
            filled += n
            for filled >= len(req) {
                if _, werr := c.Write(resp); werr != nil { return }
                copy(buf, buf[len(req):filled])
                filled -= len(req)
            }
        }
        if err != nil { return }
    }
}
func main() {
    ln, err := net.Listen("tcp", "127.0.0.1:0")
    if err != nil { panic(err) }
    const workers, perWorker = 8, 500
    var swg sync.WaitGroup
    for i := 0; i < workers; i++ {
        swg.Add(1)
        go func() {
            defer swg.Done()
            c, err := ln.Accept()
            if err == nil { handleConn(c) }
        }()
    }
    var cwg sync.WaitGroup
    counts := make([]int, workers)
    for w := 0; w < workers; w++ {
        cwg.Add(1)
        go func(idx int) {
            defer cwg.Done()
            c, err := net.Dial("tcp", ln.Addr().String())
            if err != nil { panic(err) }
            defer c.Close()
            if tc, ok := c.(*net.TCPConn); ok { tc.SetNoDelay(true) }
            rbuf := make([]byte, len(resp))
            ok := 0
            for i := 0; i < perWorker; i++ {
                if _, err := c.Write(req); err != nil { panic(err) }
                if _, err := io.ReadFull(c, rbuf); err != nil { panic(err) }
                if rbuf[len(resp)-2] == 'o' && rbuf[len(resp)-1] == 'k' { ok++ }
            }
            counts[idx] = ok
        }(w)
    }
    cwg.Wait()
    ln.Close()
    swg.Wait()
    total := 0
    for _, v := range counts { total += v }
    fmt.Println(total)
}
