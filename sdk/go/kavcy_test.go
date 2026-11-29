package kavcy

import "testing"

func TestShamirRoundtrip(t *testing.T) {
	secret := "kavcy-go-post-quantum-2026"
	shards, err := SplitSecret(secret, 5, 3)
	if err != nil {
		t.Fatalf("SplitSecret failed: %v", err)
	}
	recovered, err := CombineShares([]string{shards[0], shards[2], shards[4]})
	if err != nil {
		t.Fatalf("CombineShares failed: %v", err)
	}
	if recovered != secret {
		t.Fatalf("expected %q, got %q", secret, recovered)
	}
}
