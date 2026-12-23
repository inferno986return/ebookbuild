package jukebox

import (
	"context"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// RadioStation describes a SomaFM or independent internet radio stream for writing/typesetting focus.
type RadioStation struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Genre       string `json:"genre"`
	Description string `json:"description"`
	StreamURL   string `json:"streamUrl"`
	HomeURL     string `json:"homeUrl"`
}

// EmbeddedMix describes a curated YouTube/Spotify ambient or synthwave mix/radio station embedded in Jukebox.
type EmbeddedMix struct {
	ID          string   `json:"id"`
	Title       string   `json:"title"`
	Subtitle    string   `json:"subtitle"`
	Genre       string   `json:"genre"`
	Description string   `json:"description"`
	EmbedURL    string   `json:"embedUrl"`
	AltEmbedURL string   `json:"altEmbedUrl,omitempty"`
	ExternalURL string   `json:"externalUrl"`
	Tracks      []string `json:"tracks,omitempty"`
}

// LocalTrack represents a local audio file discovered in ~/Music or a chosen music folder.
type LocalTrack struct {
	ID        int    `json:"id"`
	Title     string `json:"title"`
	Folder    string `json:"folder"`
	FilePath  string `json:"filePath"`
	Ext       string `json:"ext"`
	SizeBytes int64  `json:"sizeBytes"`
	StreamURL string `json:"streamUrl"`
}

// StationMirrorURLs returns verified SomaFM Icecast HTTPS mirrors for a given station ID so our local Go proxy
// can automatically fail over across mirrors with zero WebView2 CORS/mixed-content issues.
func StationMirrorURLs(stationID string) []string {
	allowed := map[string]string{
		"groovesalad":  "groovesalad-128-mp3",
		"dronezone":    "dronezone-128-mp3",
		"spacestation": "spacestation-128-mp3",
		"lush":         "lush-128-mp3",
		"deepspaceone": "deepspaceone-128-mp3",
		"secretagent":  "secretagent-128-mp3",
		"defcon":       "defcon-128-mp3",
		"folkfwd":      "folkfwd-128-mp3",
		"fluid":        "fluid-128-mp3",
		"vaporwaves":   "vaporwaves-128-mp3",
		"thistle":      "thistle-128-mp3",
		"suburbsofgoa": "suburbsofgoa-128-mp3",
	}
	mount, ok := allowed[strings.ToLower(strings.TrimSpace(stationID))]
	if !ok {
		return nil
	}
	return []string{
		"https://ice1.somafm.com/" + mount,
		"https://ice2.somafm.com/" + mount,
		"https://ice4.somafm.com/" + mount,
		"https://ice6.somafm.com/" + mount,
		"https://ice5.somafm.com/" + mount,
		"https://ice3.somafm.com/" + mount,
	}
}

// RadioProxy runs a lightweight loopback-only HTTP/1.1 streaming server on 127.0.0.1:<ephemeral>
// so live infinite radio streams (SomaFM) bypass Wails v2's buffered AssetServer WebResourceRequested IPC.
type RadioProxy struct {
	mu      sync.Mutex
	srv     *http.Server
	ln      net.Listener
	baseURL string
	mirrors func(stationID string) []string
}

// StartRadioProxy launches a real streaming HTTP loopback server for SomaFM live radio.
func StartRadioProxy() (*RadioProxy, error) {
	return startRadioProxyWithMirrors(StationMirrorURLs)
}

func startRadioProxyWithMirrors(mirrorFn func(string) []string) (*RadioProxy, error) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, err
	}
	rp := &RadioProxy{
		ln:      ln,
		baseURL: "http://" + ln.Addr().String(),
		mirrors: mirrorFn,
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/radio/", rp.handleRadio)
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		_, _ = w.Write([]byte("ok"))
	})
	rp.srv = &http.Server{Handler: mux}
	go func() { _ = rp.srv.Serve(ln) }()
	return rp, nil
}

// BaseURL returns the loopback base URL (e.g. "http://127.0.0.1:54321").
func (rp *RadioProxy) BaseURL() string {
	if rp == nil {
		return ""
	}
	return rp.baseURL
}

// Close shuts down the loopback streaming server cleanly.
func (rp *RadioProxy) Close() error {
	if rp == nil {
		return nil
	}
	rp.mu.Lock()
	srv := rp.srv
	rp.srv = nil
	rp.mu.Unlock()
	if srv != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		return srv.Shutdown(ctx)
	}
	return nil
}

func (rp *RadioProxy) handleRadio(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	stationID := strings.TrimPrefix(r.URL.Path, "/radio/")
	if idx := strings.IndexByte(stationID, '/'); idx >= 0 {
		stationID = stationID[:idx]
	}
	mirrors := rp.mirrors(stationID)
	if len(mirrors) == 0 {
		http.NotFound(w, r)
		return
	}

	client := &http.Client{
		Transport: &http.Transport{
			DialContext:           (&net.Dialer{Timeout: 8 * time.Second, KeepAlive: 30 * time.Second}).DialContext,
			TLSHandshakeTimeout:   8 * time.Second,
			ResponseHeaderTimeout: 10 * time.Second,
			DisableCompression:    true,
		},
	}

	var upstream *http.Response
	var lastErr error
	for _, streamURL := range mirrors {
		req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, streamURL, nil)
		if err != nil {
			lastErr = err
			continue
		}
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36")
		req.Header.Set("Accept", "audio/mpeg, audio/*;q=0.9, */*;q=0.5")
		req.Header.Set("Icy-MetaData", "0")
		resp, err := client.Do(req)
		if err == nil && resp.StatusCode >= 200 && resp.StatusCode < 300 {
			upstream = resp
			break
		}
		if err != nil {
			lastErr = err
		} else {
			lastErr = fmt.Errorf("HTTP %d", resp.StatusCode)
			_ = resp.Body.Close()
		}
	}
	if upstream == nil {
		msg := "SomaFM stream unreachable"
		if lastErr != nil {
			msg = fmt.Sprintf("SomaFM stream unreachable: %v", lastErr)
		}
		http.Error(w, msg, http.StatusBadGateway)
		return
	}
	defer upstream.Body.Close()

	ct := upstream.Header.Get("Content-Type")
	if ct == "" {
		ct = "audio/mpeg"
	}
	w.Header().Set("Content-Type", ct)
	w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
	w.Header().Set("Pragma", "no-cache")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)

	flusher, hasFlush := w.(http.Flusher)
	if hasFlush {
		flusher.Flush()
	}
	buf := make([]byte, 8*1024)
	for {
		n, rerr := upstream.Body.Read(buf)
		if n > 0 {
			if _, werr := w.Write(buf[:n]); werr != nil {
				return
			}
			if hasFlush {
				flusher.Flush()
			}
		}
		if rerr != nil {
			return
		}
	}
}

// SomaFMStations returns curated ad-free SomaFM focus/ambient channels routed via Studio's local Go stream proxy.
func SomaFMStations() []RadioStation {
	return []RadioStation{
		{ID: "groovesalad", Name: "SomaFM: Groove Salad", Genre: "Ambient / Downtempo", Description: "A nicely chilled plate of ambient/downtempo beats and grooves.", StreamURL: "/jukebox-radio/groovesalad", HomeURL: "https://somafm.com/groovesalad/"},
		{ID: "dronezone", Name: "SomaFM: Drone Zone", Genre: "Atmospheric Ambient", Description: "Served best chilled, safe with most medications — atmospheric textures.", StreamURL: "/jukebox-radio/dronezone", HomeURL: "https://somafm.com/dronezone/"},
		{ID: "spacestation", Name: "SomaFM: Space Station Soma", Genre: "Spaced-Out Electronica", Description: "Tune in, turn on, space out — mid-tempo ambient and electronica.", StreamURL: "/jukebox-radio/spacestation", HomeURL: "https://somafm.com/spacestation/"},
		{ID: "vaporwaves", Name: "SomaFM: Vaporwaves", Genre: "Chillwave / Vaporwave", Description: "All Vaporwave. All the time. Retro chillwave, synth nostalgia & dreamy beats.", StreamURL: "/jukebox-radio/vaporwaves", HomeURL: "https://somafm.com/vaporwaves/"},
		{ID: "lush", Name: "SomaFM: Lush", Genre: "Sensuous Vocals / Chill", Description: "Mostly female vocals with an electronic influence.", StreamURL: "/jukebox-radio/lush", HomeURL: "https://somafm.com/lush/"},
		{ID: "deepspaceone", Name: "SomaFM: Deep Space One", Genre: "Deep Ambient Space", Description: "Deep ambient electronic, experimental and space music for long proofing sessions.", StreamURL: "/jukebox-radio/deepspaceone", HomeURL: "https://somafm.com/deepspaceone/"},
		{ID: "secretagent", Name: "SomaFM: Secret Agent", Genre: "Lounge / Soundtrack", Description: "The soundtrack for your stylish, mysterious, dangerous publishing life.", StreamURL: "/jukebox-radio/secretagent", HomeURL: "https://somafm.com/secretagent/"},
		{ID: "defcon", Name: "SomaFM: DEF CON Radio", Genre: "Coding / Hacker Beats", Description: "Music for hacking, coding EPUB CSS, and late-night Go builds.", StreamURL: "/jukebox-radio/defcon", HomeURL: "https://somafm.com/defcon/"},
		{ID: "folkfwd", Name: "SomaFM: Folk Forward", Genre: "Indie Folk / Acoustic", Description: "Indie folk, alt-folk and the occasional folk classics.", StreamURL: "/jukebox-radio/folkfwd", HomeURL: "https://somafm.com/folkfwd/"},
		{ID: "fluid", Name: "SomaFM: Fluid", Genre: "Instrumental Hip-Hop / Soul", Description: "Drown in the electronic sound of instrumental hiphop, future soul and liquid trap.", StreamURL: "/jukebox-radio/fluid", HomeURL: "https://somafm.com/fluid/"},
		{ID: "thistle", Name: "SomaFM: ThistleRadio", Genre: "Celtic / Folk", Description: "Exploring music from Celtic roots and branches.", StreamURL: "/jukebox-radio/thistle", HomeURL: "https://somafm.com/thistle/"},
		{ID: "suburbsofgoa", Name: "SomaFM: Suburbs of Goa", Genre: "Desi / World Beats", Description: "Desi-influenced Asian world beats and beyond.", StreamURL: "/jukebox-radio/suburbsofgoa", HomeURL: "https://somafm.com/suburbsofgoa/"},
	}
}

// FeaturedMixes returns curated embedded focus mixes including Odysseus Chillwave collections and GTA IV's The Journey radio station.
func FeaturedMixes() []EmbeddedMix {
	return []EmbeddedMix{
		{
			ID:          "odysseus-waves",
			Title:       "Odysseus — Waves (A Chillwave Mix)",
			Subtitle:    "@OdysseusOfficial · Chillwave / Synthwave / Retrowave",
			Genre:       "Chillwave",
			Description: "Iconic Odysseus synthwave & chillwave writing mix — warm analog pads, nocturnal grooves, and deep flow state for long editing sessions.",
			EmbedURL:    "https://www.youtube-nocookie.com/embed/kwLTw8F8yN8?rel=0",
			ExternalURL: "https://www.youtube.com/watch?v=kwLTw8F8yN8",
		},
		{
			ID:          "odysseus-oasis",
			Title:       "Odysseus — O A S I S (Synthwave / Chillwave Mix)",
			Subtitle:    "@OdysseusOfficial · Futurewave / Chillwave / Retrowave",
			Genre:       "Chillwave / Synthwave",
			Description: "Sun-bleached synthwave & chillwave soundscape curated by Odysseus (includes an Internet Archive backup player if YouTube is unavailable).",
			EmbedURL:    "https://www.youtube-nocookie.com/embed/Gwub_t83tGo?rel=0",
			AltEmbedURL: "https://archive.org/embed/the-oasis-synthwave-mix",
			ExternalURL: "https://www.youtube.com/watch?v=Gwub_t83tGo",
		},
		{
			ID:          "gta4-the-journey",
			Title:       "GTA IV — The Journey (Full Radio Station)",
			Subtitle:    "Hosted by the Computer Voice · Liberty City Ambient & Downtempo",
			Genre:       "Ambient / Electronic",
			Description: "The legendary late-night Liberty City ambient/chillout station from Grand Theft Auto IV — Aphex Twin, Tangerine Dream, Jean-Michel Jarre, Philip Glass & more.",
			EmbedURL:    "https://www.youtube-nocookie.com/embed/F9bbEK42-J0?rel=0",
			AltEmbedURL: "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGIcDKCs?utm_source=generator&theme=0",
			ExternalURL: "https://www.youtube.com/watch?v=F9bbEK42-J0",
			Tracks: []string{
				"Global Communication — 5:23 (Maiden Voyage)",
				"Terry Riley — A Rainbow in Curved Air",
				"Steve Roach — Arrival",
				"Michael Shrieve feat. Kevin Shrieve & Klaus Schulze — Communiqué: 'Approach Spiral'",
				"Jean-Michel Jarre — Oxygène, Pt. 4",
				"Philip Glass — Pruit Igoe",
				"Tangerine Dream — Remote Viewing",
				"Aphex Twin — Z Twig",
				"Ray Lynch — The Oh of Pleasure",
			},
		},
	}
}

// DefaultMusicDir returns the user's ~/Music directory.
func DefaultMusicDir() string {
	home, err := os.UserHomeDir()
	if err != nil {
		return ""
	}
	return filepath.Join(home, "Music")
}

// ScanLocalMusic walks dir (defaulting to ~/Music) and returns audio tracks sorted by folder & title.
func ScanLocalMusic(dir string, maxTracks int) (string, []LocalTrack, error) {
	if strings.TrimSpace(dir) == "" {
		dir = DefaultMusicDir()
	}
	if maxTracks <= 0 {
		maxTracks = 500
	}
	tracks := make([]LocalTrack, 0)
	info, err := os.Stat(dir)
	if err != nil || !info.IsDir() {
		return dir, tracks, nil
	}

	audioExts := map[string]bool{
		".mp3": true, ".m4a": true, ".ogg": true, ".oga": true, ".opus": true, ".wav": true, ".flac": true,
	}

	_ = filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		if len(tracks) >= maxTracks {
			return filepath.SkipAll
		}
		ext := strings.ToLower(filepath.Ext(p))
		if !audioExts[ext] {
			return nil
		}
		st, serr := d.Info()
		if serr != nil {
			return nil
		}
		relDir := filepath.Base(filepath.Dir(p))
		title := strings.TrimSuffix(filepath.Base(p), filepath.Ext(p))
		tracks = append(tracks, LocalTrack{
			Title:     title,
			Folder:    relDir,
			FilePath:  p,
			Ext:       ext,
			SizeBytes: st.Size(),
		})
		return nil
	})

	sort.Slice(tracks, func(i, j int) bool {
		if tracks[i].Folder != tracks[j].Folder {
			return strings.ToLower(tracks[i].Folder) < strings.ToLower(tracks[j].Folder)
		}
		return strings.ToLower(tracks[i].Title) < strings.ToLower(tracks[j].Title)
	})
	for i := range tracks {
		tracks[i].ID = i + 1
	}
	return dir, tracks, nil
}
