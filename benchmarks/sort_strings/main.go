package main

import (
	"fmt"
	"slices"
)

func main() {
	const n = 300000
	const hex = "0123456789abcdef"
	v := make([]string, n)
	var state uint64 = 0xfeedfacecafebabe
	var buf [18]byte
	buf[0] = 'k'
	buf[1] = '_'
	buf[14] = '_'

	for i := 0; i < n; i++ {
		state = state*6364136223846793005 + 1442695040888963407
		x := state
		for j := 0; j < 12; j++ {
			buf[2+j] = hex[x&15]
			x >>= 4
		}
		buf[15] = hex[(i>>8)&15]
		buf[16] = hex[(i>>4)&15]
		buf[17] = hex[i&15]
		v[i] = string(buf[:])
	}

	slices.Sort(v)

	var h uint64 = 14695981039346656037
	for _, s := range v {
		h = (h ^ uint64(s[2])) * 1099511628211
		h = (h ^ uint64(s[13])) * 1099511628211
	}
	fmt.Printf("%s:%s:%s:%016x\n", v[0], v[n/2], v[n-1], h)
}
