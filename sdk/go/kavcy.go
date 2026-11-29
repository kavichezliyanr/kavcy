// Package kavcy provides GF(2^8) Shamir's Secret Sharing and local RAG chunking compatible with Kavcy vaults.
package kavcy

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strconv"
	"strings"
)

var (
	gfExp [512]byte
	gfLog [256]byte
)

func init() {
	x := 1
	for i := 0; i < 255; i++ {
		gfExp[i] = byte(x)
		gfLog[x] = byte(i)
		x2 := (x << 1)
		if x&0x80 != 0 {
			x2 ^= 0x11b
		}
		x = x2 ^ x
	}
	for i := 255; i < 512; i++ {
		gfExp[i] = gfExp[i-255]
	}
}

func gfMul(a, b byte) byte {
	if a == 0 || b == 0 {
		return 0
	}
	return gfExp[int(gfLog[a])+int(gfLog[b])]
}

func gfDiv(a, b byte) byte {
	if a == 0 {
		return 0
	}
	return gfExp[(int(gfLog[a])-int(gfLog[b])+255)%255]
}

// SplitSecret splits a UTF-8 secret into totalShares Kavcy Shamir shards requiring threshold shards to recover.
func SplitSecret(secret string, totalShares, threshold int) ([]string, error) {
	if threshold < 2 || totalShares < threshold || totalShares > 255 {
		return nil, errors.New("invalid Shamir parameters")
	}
	data := []byte(secret)
	shares := make([][]byte, totalShares)
	for s := range shares {
		shares[s] = make([]byte, len(data))
	}
	coeffs := make([]byte, threshold)
	for i, b := range data {
		coeffs[0] = b
		if _, err := rand.Read(coeffs[1:]); err != nil {
			return nil, err
		}
		for s := 0; s < totalShares; s++ {
			x := byte(s + 1)
			var y byte
			for c := threshold - 1; c >= 0; c-- {
				y = gfMul(y, x) ^ coeffs[c]
			}
			shares[s][i] = y
		}
	}
	out := make([]string, totalShares)
	for s := range shares {
		out[s] = fmt.Sprintf("kavcy-shard-v1:%d:%d:%s", threshold, s+1, hex.EncodeToString(shares[s]))
	}
	return out, nil
}

// CombineShares reconstructs the original UTF-8 secret from M Kavcy Shamir shards.
func CombineShares(shards []string) (string, error) {
	type parsedShard struct {
		threshold int
		x         byte
		y         []byte
	}
	var list []parsedShard
	for _, line := range shards {
		parts := strings.Split(strings.TrimSpace(line), ":")
		if len(parts) != 4 || parts[0] != "kavcy-shard-v1" {
			return "", errors.New("invalid kavcy shard format")
		}
		t, _ := strconv.Atoi(parts[1])
		x, _ := strconv.Atoi(parts[2])
		y, err := hex.DecodeString(parts[3])
		if err != nil {
			return "", err
		}
		list = append(list, parsedShard{threshold: t, x: byte(x), y: y})
	}
	if len(list) < 2 || len(list) < list[0].threshold {
		return "", errors.New("insufficient shards")
	}
	used := list[:list[0].threshold]
	out := make([]byte, len(used[0].y))
	for b := range out {
		var acc byte
		for i := range used {
			var basis byte = 1
			for j := range used {
				if i != j {
					basis = gfMul(basis, gfDiv(used[j].x, used[j].x^used[i].x))
				}
			}
			acc ^= gfMul(used[i].y[b], basis)
		}
		out[b] = acc
	}
	return string(out), nil
}
