package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
)

func main() {
	const chunk = 1024 * 1024
	const blocks = 128
	buf := make([]byte, chunk)
	for j := 0; j < chunk; j++ {
		buf[j] = byte((j*31 + 17) & 255)
	}

	h := sha256.New()
	for i := 0; i < blocks; i++ {
		buf[0] = byte(i & 255)
		buf[chunk-1] = byte((i * 7) & 255)
		h.Write(buf)
	}
	fmt.Println(hex.EncodeToString(h.Sum(nil)))
}
