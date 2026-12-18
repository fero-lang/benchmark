package main
import ("fmt"; "io"; "net")
func main() {
    ln, err := net.Listen("tcp", "127.0.0.1:0")
    if err != nil { panic(err) }
    done := make(chan struct{})
    go func() {
        defer close(done)
        c, err := ln.Accept()
        if err != nil { return }
        defer c.Close()
        if tc, ok := c.(*net.TCPConn); ok { tc.SetNoDelay(true) }
        var buf [64]byte
        for {
            if _, err := io.ReadFull(c, buf[:]); err != nil { return }
            if _, err := c.Write(buf[:]); err != nil { return }
        }
    }()
    c, err := net.Dial("tcp", ln.Addr().String())
    if err != nil { panic(err) }
    if tc, ok := c.(*net.TCPConn); ok { tc.SetNoDelay(true) }
    var msg, resp [64]byte
    for i := range msg { msg[i] = 'x' }
    total := 0
    for i := 0; i < 20000; i++ {
        if _, err := c.Write(msg[:]); err != nil { panic(err) }
        if _, err := io.ReadFull(c, resp[:]); err != nil { panic(err) }
        total += len(resp)
    }
    c.Close()
    ln.Close()
    <-done
    fmt.Println(total)
}
