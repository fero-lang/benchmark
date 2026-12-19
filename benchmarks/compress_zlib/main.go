package main

import (
	"bytes"
	"compress/zlib"
	"fmt"
	"io"
)

func buildPayload(nRecords int) []byte {
	prefixes := [16]string{
		`{"svc":"auth","ev":"login","id":`,
		`{"svc":"auth","ev":"token","id":`,
		`{"svc":"bill","ev":"order","id":`,
		`{"svc":"bill","ev":"invoi","id":`,
		`{"svc":"edge","ev":"route","id":`,
		`{"svc":"edge","ev":"cache","id":`,
		`{"svc":"data","ev":"query","id":`,
		`{"svc":"data","ev":"write","id":`,
		`{"svc":"mail","ev":"queue","id":`,
		`{"svc":"mail","ev":"bounc","id":`,
		`{"svc":"push","ev":"alert","id":`,
		`{"svc":"push","ev":"retry","id":`,
		`{"svc":"srch","ev":"index","id":`,
		`{"svc":"srch","ev":"match","id":`,
		`{"svc":"sync","ev":"delta","id":`,
		`{"svc":"sync","ev":"merge","id":`,
	}
	suffixes := [8]string{
		"ok_200", "ok_201", "ok_204", "er_400",
		"er_404", "er_429", "er_500", "er_503",
	}
	const hex = "0123456789abcdef"

	raw := make([]byte, 0, nRecords*64)
	var state uint64 = 0x13579bdf2468ace0
	for i := 0; i < nRecords; i++ {
		state = state*6364136223846793005 + 1442695040888963407
		raw = append(raw, prefixes[i&15]...)
		hi := uint32(state >> 32)
		for s := uint(0); s < 8; s++ {
			raw = append(raw, hex[(hi>>(28-s*4))&15])
		}
		raw = append(raw, `,"v":`...)
		mid := uint32((state >> 16) & 0xffff)
		for s := uint(0); s < 4; s++ {
			raw = append(raw, hex[(mid>>(12-s*4))&15])
		}
		raw = append(raw, `,"t":"`...)
		raw = append(raw, suffixes[(state>>8)&7]...)
		raw = append(raw, "\"}\n"...)
	}
	return raw
}

func fnv1a(data []byte) uint64 {
	var h uint64 = 14695981039346656037
	for _, b := range data {
		h = (h ^ uint64(b)) * 1099511628211
	}
	return h
}

func main() {
	const nRecords = 131072
	raw := buildPayload(nRecords)

	var comp bytes.Buffer
	comp.Grow(len(raw) / 2)
	w := zlib.NewWriter(&comp)
	if _, err := w.Write(raw); err != nil {
		panic(err)
	}
	if err := w.Close(); err != nil {
		panic(err)
	}
	if comp.Len() == 0 || comp.Len() >= len(raw)/2 {
		panic("unexpected compressed size")
	}

	r, err := zlib.NewReader(bytes.NewReader(comp.Bytes()))
	if err != nil {
		panic(err)
	}
	var out bytes.Buffer
	out.Grow(len(raw))
	if _, err := io.Copy(&out, r); err != nil {
		panic(err)
	}
	r.Close()
	if out.Len() != len(raw) {
		panic("length mismatch")
	}

	h := fnv1a(out.Bytes())
	fmt.Printf("%d:%016x\n", out.Len(), h)
}
