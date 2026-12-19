package main

import (
	"fmt"
	"regexp"
	"strconv"
)

func main() {
	levels := [5]string{"INFO", "WARN", "ERROR", "DEBUG", "TRACE"}
	users := [6]string{"alice", "bob_42", "charlie9", "dave_ops", "eve_admin", "frank01"}
	const nLines = 30000
	lines := make([]string, nLines)
	for i := 0; i < nLines; i++ {
		if i%5 == 0 {
			lines[i] = fmt.Sprintf("--- heartbeat tick %d ok ---", i)
		} else {
			day := (i % 28) + 1
			mon := (i % 12) + 1
			lvl := levels[i%5]
			usr := users[i%6]
			ms := (i*13 + 7) % 9999
			lines[i] = fmt.Sprintf("2026-%02d-%02d %s user=%s ms=%d path=/api/v1/item/%d", mon, day, lvl, usr, ms, i)
		}
	}

	re := regexp.MustCompile(`([0-9]{4}-[0-9]{2}-[0-9]{2}) (INFO|WARN|ERROR) user=([a-z0-9_]+) ms=([0-9]+)`)
	matched := 0
	var sumMs int64
	sumUlen := 0
	for _, line := range lines {
		if m := re.FindStringSubmatch(line); m != nil {
			matched++
			sumUlen += len(m[3])
			v, _ := strconv.ParseInt(m[4], 10, 64)
			sumMs += v
		}
	}
	fmt.Printf("%d:%d:%d\n", matched, sumUlen, sumMs)
}
