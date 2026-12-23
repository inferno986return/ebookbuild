package jukebox

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestRadioProxyStreamsImmediatelyAndFailsOver(t *testing.T) {
	// Mirror 1 returns 503 to verify automatic failover.
	deadMirror := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "mirror busy", http.StatusServiceUnavailable)
	}))
	defer deadMirror.Close()

	// Mirror 2 streams chunked audio bytes and stays open (simulating live SomaFM radio).
	chunkSent := make(chan struct{})
	stopStream := make(chan struct{})
	liveMirror := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "audio/mpeg")
		w.WriteHeader(http.StatusOK)
		fl, _ := w.(http.Flusher)
		_, _ = w.Write([]byte("MP3FRAME1"))
		if fl != nil {
			fl.Flush()
		}
		close(chunkSent)
		select {
		case <-stopStream:
		case <-r.Context().Done():
		}
	}))
	defer func() {
		close(stopStream)
		liveMirror.Close()
	}()

	rp, err := startRadioProxyWithMirrors(func(id string) []string {
		if id == "teststation" {
			return []string{deadMirror.URL, liveMirror.URL}
		}
		return nil
	})
	if err != nil {
		t.Fatalf("startRadioProxy: %v", err)
	}
	defer rp.Close()

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Get(rp.BaseURL() + "/radio/teststation")
	if err != nil {
		t.Fatalf("GET /radio/teststation: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", resp.StatusCode)
	}
	if ct := resp.Header.Get("Content-Type"); ct != "audio/mpeg" {
		t.Fatalf("expected Content-Type audio/mpeg, got %q", ct)
	}
	<-chunkSent

	buf := make([]byte, 9)
	n, err := resp.Body.Read(buf)
	if err != nil || n == 0 {
		t.Fatalf("expected immediate streaming chunk before EOF, got n=%d err=%v", n, err)
	}
	if string(buf[:n]) != "MP3FRAME1" {
		t.Fatalf("unexpected chunk %q", string(buf[:n]))
	}
}
