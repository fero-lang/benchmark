package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	const n = 300000
	var sumI int64
	var sumF int64
	var state uint64 = 0x123456789abcdef0
	buf := make([]byte, 0, 64)

	for i := 0; i < n; i++ {
		state = state*6364136223846793005 + 1442695040888963407
		iv := int64(state>>33) - 1073741824
		cents := (int64(state>>16) % 200001) - 100000
		fv := float64(cents) / 100.0

		buf = buf[:0]
		buf = strconv.AppendInt(buf, iv, 10)
		buf = append(buf, ',')
		buf = strconv.AppendFloat(buf, fv, 'f', 2, 64)
		s := string(buf)
		a, b, _ := strings.Cut(s, ",")
		pi, _ := strconv.ParseInt(a, 10, 64)
		pf, _ := strconv.ParseFloat(b, 64)
		sumI += pi
		var scaled int64
		if pf >= 0 {
			scaled = int64(pf*100.0 + 0.5)
		} else {
			scaled = int64(pf*100.0 - 0.5)
		}
		sumF += scaled
	}
	fmt.Printf("%d:%d\n", sumI, sumF)
}
