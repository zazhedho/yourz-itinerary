package servicetripinvitation

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
)

const tokenBytes = 32

func newToken() (string, error) {
	var data [tokenBytes]byte
	if _, err := rand.Read(data[:]); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(data[:]), nil
}

func hashToken(token string) string {
	hash := sha256.Sum256([]byte(token))
	return hex.EncodeToString(hash[:])
}

func validTokenLength(token string) bool {
	return len(token) == base64.RawURLEncoding.EncodedLen(tokenBytes)
}
