package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	wordsBase := [16]string{
		"The", "Quick", "Brown", "Fox", "Jumps", "Over", "Lazy", "Dogs",
		"Fero", "Fast", "Native", "Systems", "Compiler", "Memory", "Async", "Stream",
	}
	const nLines = 80000
	var sb strings.Builder
	sb.Grow(nLines * 88)
	for i := 0; i < nLines; i++ {
		sb.WriteString(wordsBase[i&15])
		sb.WriteByte(' ')
		sb.WriteString(wordsBase[(i*3+1)&15])
		sb.WriteByte(' ')
		sb.WriteString(wordsBase[(i*7+2)&15])
		sb.WriteString(" Sector_")
		sb.WriteString(strconv.Itoa(i % 251))
		sb.WriteString(" Alpha_")
		sb.WriteString(strconv.Itoa(i % 97))
		sb.WriteString(" Beta_")
		sb.WriteString(strconv.Itoa(i % 53))
		sb.WriteString(" Gamma_")
		sb.WriteString(strconv.Itoa(i % 193))
		sb.WriteByte('\n')
	}
	text := sb.String()

	counts := make(map[string]int)
	total := 0
	for _, tok := range strings.Fields(text) {
		lower := strings.ToLower(tok)
		counts[lower]++
		total++
	}

	fmt.Printf("%d:%d:%d:%d:%d\n", len(counts), total, counts["the"], counts["sector_42"], counts["gamma_100"])
}
