package main

import "fmt"

func main() {
	const window = 4096
	const iters = 200000
	slots := make([][]byte, window)

	var acc uint64
	for i := 0; i < iters; i++ {
		n := 1024 + ((i * 37) % 6144)
		buf := make([]byte, n)
		for k := 0; k < n; k += 64 {
			buf[k] = byte((i + k) & 255)
		}
		buf[n-1] = byte(i & 255)

		idx := i & (window - 1)
		if old := slots[idx]; len(old) > 0 {
			acc += uint64(old[0]) + uint64(old[len(old)-1]) + uint64(len(old))
		}
		slots[idx] = buf
	}

	for _, s := range slots {
		if len(s) > 0 {
			acc += uint64(s[0]) + uint64(s[len(s)-1]) + uint64(len(s))
		}
	}
	fmt.Println(acc)
}
