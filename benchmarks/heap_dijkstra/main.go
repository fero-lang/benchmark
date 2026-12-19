package main

import (
	"container/heap"
	"fmt"
)

type Edge struct {
	to int
	w  int64
}

type State struct {
	dist int64
	node int
}

type MinHeap []State

func (h MinHeap) Len() int { return len(h) }
func (h MinHeap) Less(i, j int) bool {
	if h[i].dist != h[j].dist {
		return h[i].dist < h[j].dist
	}
	return h[i].node < h[j].node
}
func (h MinHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *MinHeap) Push(x any)   { *h = append(*h, x.(State)) }
func (h *MinHeap) Pop() any {
	old := *h
	n := len(old)
	item := old[n-1]
	*h = old[:n-1]
	return item
}

func main() {
	const n = 50000
	adj := make([][]Edge, n)
	for i := 0; i < n; i++ {
		adj[i] = make([]Edge, 0, 5)
	}

	var state uint64 = 0x9e3779b97f4a7c15
	for u := 0; u < n; u++ {
		w0 := int64((u*7+3)%97 + 1)
		adj[u] = append(adj[u], Edge{to: (u + 1) % n, w: w0})
		for k := 0; k < 4; k++ {
			state = state*6364136223846793005 + 1442695040888963407
			v := int((state >> 16) % uint64(n))
			w := int64((state>>8)%997 + 1)
			adj[u] = append(adj[u], Edge{to: v, w: w})
		}
	}

	const inf int64 = 1000000000000000
	dist := make([]int64, n)
	for i := range dist {
		dist[i] = inf
	}
	dist[0] = 0
	h := &MinHeap{State{dist: 0, node: 0}}
	heap.Init(h)

	for h.Len() > 0 {
		cur := heap.Pop(h).(State)
		if cur.dist > dist[cur.node] {
			continue
		}
		for _, e := range adj[cur.node] {
			nd := cur.dist + e.w
			if nd < dist[e.to] {
				dist[e.to] = nd
				heap.Push(h, State{dist: nd, node: e.to})
			}
		}
	}

	var sum, maxD int64
	for _, d := range dist {
		sum += d
		if d > maxD {
			maxD = d
		}
	}
	fmt.Printf("%d:%d:%d\n", sum, maxD, dist[n-1])
}
