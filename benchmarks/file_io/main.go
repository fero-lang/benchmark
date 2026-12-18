package main
import ("fmt"; "io"; "os"; "path/filepath")
func main() {
    const chunkSize = 65536
    const chunks = 2048
    buf := make([]byte, chunkSize)
    for i := 0; i < chunkSize; i++ { buf[i] = byte((i*37 + 17) & 0xff) }
    path := filepath.Join(os.TempDir(), fmt.Sprintf("go-bench-io-%d.bin", os.Getpid()))
    f, err := os.Create(path)
    if err != nil { panic(err) }
    for i := 0; i < chunks; i++ {
        if _, err := f.Write(buf); err != nil { panic(err) }
    }
    f.Close()
    f, err = os.Open(path)
    if err != nil { panic(err) }
    var hash uint32 = 2166136261
    rbuf := make([]byte, chunkSize)
    for {
        n, err := f.Read(rbuf)
        for i := 0; i < n; i++ { hash = (hash ^ uint32(rbuf[i])) * 16777619 }
        if err == io.EOF { break }
        if err != nil { panic(err) }
    }
    f.Close()
    os.Remove(path)
    fmt.Println(hash)
}
