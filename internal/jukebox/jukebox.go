package jukebox

import (
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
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

// SomaFMStations returns curated ad-free SomaFM focus/ambient channels (direct Icecast MP3 streams).
func SomaFMStations() []RadioStation {
	return []RadioStation{
		{ID: "groovesalad", Name: "SomaFM: Groove Salad", Genre: "Ambient / Downtempo", Description: "A nicely chilled plate of ambient/downtempo beats and grooves.", StreamURL: "https://ice2.somafm.com/groovesalad-128-mp3", HomeURL: "https://somafm.com/groovesalad/"},
		{ID: "dronezone", Name: "SomaFM: Drone Zone", Genre: "Atmospheric Ambient", Description: "Served best chilled, safe with most medications — atmospheric textures.", StreamURL: "https://ice2.somafm.com/dronezone-128-mp3", HomeURL: "https://somafm.com/dronezone/"},
		{ID: "spacestation", Name: "SomaFM: Space Station Soma", Genre: "Spaced-Out Electronica", Description: "Tune in, turn on, space out — mid-tempo ambient and electronica.", StreamURL: "https://ice2.somafm.com/spacestation-128-mp3", HomeURL: "https://somafm.com/spacestation/"},
		{ID: "lush", Name: "SomaFM: Lush", Genre: "Sensuous Vocals / Chill", Description: "Mostly female vocals with an electronic influence.", StreamURL: "https://ice2.somafm.com/lush-128-mp3", HomeURL: "https://somafm.com/lush/"},
		{ID: "deepspaceone", Name: "SomaFM: Deep Space One", Genre: "Deep Ambient Space", Description: "Deep ambient electronic, experimental and space music for long proofing sessions.", StreamURL: "https://ice2.somafm.com/deepspaceone-128-mp3", HomeURL: "https://somafm.com/deepspaceone/"},
		{ID: "secretagent", Name: "SomaFM: Secret Agent", Genre: "Lounge / Soundtrack", Description: "The soundtrack for your stylish, mysterious, dangerous publishing life.", StreamURL: "https://ice2.somafm.com/secretagent-128-mp3", HomeURL: "https://somafm.com/secretagent/"},
		{ID: "defcon", Name: "SomaFM: DEF CON Radio", Genre: "Coding / Hacker Beats", Description: "Music for hacking, coding EPUB CSS, and late-night Go builds.", StreamURL: "https://ice2.somafm.com/defcon-128-mp3", HomeURL: "https://somafm.com/defcon/"},
		{ID: "folkfwd", Name: "SomaFM: Folk Forward", Genre: "Indie Folk / Acoustic", Description: "Indie folk, alt-folk and the occasional folk classics.", StreamURL: "https://ice2.somafm.com/folkfwd-128-mp3", HomeURL: "https://somafm.com/folkfwd/"},
		{ID: "fluid", Name: "SomaFM: Fluid", Genre: "Instrumental Hip-Hop / Soul", Description: "Drown in the electronic sound of instrumental hiphop, future soul and liquid trap.", StreamURL: "https://ice2.somafm.com/fluid-128-mp3", HomeURL: "https://somafm.com/fluid/"},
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
