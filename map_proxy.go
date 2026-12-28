package main

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

const studioMapUserAgent = "EbookbuildStudio/1.0 (+https://github.com/inferno986return/ebookbuild; desktop e-book authoring IDE)"

type cachedTile struct {
	data        []byte
	contentType string
	storedAt    time.Time
}

var (
	mapHTTPClient = &http.Client{Timeout: 12 * time.Second}
	mapTileMu     sync.RWMutex
	mapTileCache  = map[string]cachedTile{}
)

// serveMapTileProxy proxies Leaflet map tiles with an honest, compliant User-Agent and
// in-memory caching so WebView2's wails:// origin never triggers OpenStreetMap's Referer/UA block.
// Route: /map-tile/{layer}/{z}/{x}/{y}.png  where layer is carto | osm | topo
func (a *App) serveMapTileProxy(w http.ResponseWriter, r *http.Request) {
	rel := strings.TrimPrefix(r.URL.Path, "/map-tile/")
	parts := strings.Split(rel, "/")
	if len(parts) != 4 {
		http.NotFound(w, r)
		return
	}
	layer := strings.ToLower(strings.TrimSpace(parts[0]))
	z, err1 := strconv.Atoi(parts[1])
	x, err2 := strconv.Atoi(parts[2])
	yStr := strings.TrimSuffix(parts[3], ".png")
	y, err3 := strconv.Atoi(yStr)
	if err1 != nil || err2 != nil || err3 != nil || z < 0 || z > 19 || x < 0 || y < 0 {
		http.Error(w, "invalid tile coords", http.StatusBadRequest)
		return
	}

	var upstream string
	switch layer {
	case "carto":
		sub := []string{"a", "b", "c", "d"}[(x+y)%4]
		upstream = fmt.Sprintf("https://%s.basemaps.cartocdn.com/rastertiles/voyager/%d/%d/%d.png", sub, z, x, y)
	case "topo":
		sub := []string{"a", "b", "c"}[(x+y)%3]
		upstream = fmt.Sprintf("https://%s.tile.opentopomap.org/%d/%d/%d.png", sub, z, x, y)
	case "osm":
		upstream = fmt.Sprintf("https://tile.openstreetmap.org/%d/%d/%d.png", z, x, y)
	default:
		http.NotFound(w, r)
		return
	}

	cacheKey := fmt.Sprintf("%s/%d/%d/%d", layer, z, x, y)
	mapTileMu.RLock()
	if hit, ok := mapTileCache[cacheKey]; ok && time.Since(hit.storedAt) < 24*time.Hour {
		mapTileMu.RUnlock()
		w.Header().Set("Content-Type", hit.contentType)
		w.Header().Set("Cache-Control", "public, max-age=86400")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		_, _ = w.Write(hit.data)
		return
	}
	mapTileMu.RUnlock()

	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, upstream, nil)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	req.Header.Set("User-Agent", studioMapUserAgent)
	req.Header.Set("Accept", "image/png,image/webp,image/*,*/*;q=0.8")
	req.Header.Set("Referer", "https://github.com/inferno986return/ebookbuild")

	resp, err := mapHTTPClient.Do(req)
	if err != nil {
		http.Error(w, "tile upstream unavailable", http.StatusBadGateway)
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		http.Error(w, fmt.Sprintf("tile upstream status %d", resp.StatusCode), resp.StatusCode)
		return
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))
	if err != nil {
		http.Error(w, "tile read error", http.StatusBadGateway)
		return
	}
	ct := resp.Header.Get("Content-Type")
	if ct == "" {
		ct = "image/png"
	}

	mapTileMu.Lock()
	if len(mapTileCache) > 600 {
		// Simple eviction cap
		mapTileCache = map[string]cachedTile{}
	}
	mapTileCache[cacheKey] = cachedTile{data: body, contentType: ct, storedAt: time.Now()}
	mapTileMu.Unlock()

	w.Header().Set("Content-Type", ct)
	w.Header().Set("Cache-Control", "public, max-age=86400")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	_, _ = w.Write(body)
}

// serveMapGeocodeProxy proxies OpenStreetMap Nominatim search with a compliant User-Agent.
// Route: /map-geocode?q=...
func (a *App) serveMapGeocodeProxy(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		http.Error(w, "missing query", http.StatusBadRequest)
		return
	}
	upstream := "https://nominatim.openstreetmap.org/search?format=json&limit=3&q=" + url.QueryEscape(q)
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, upstream, nil)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	req.Header.Set("User-Agent", studioMapUserAgent)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Referer", "https://github.com/inferno986return/ebookbuild")

	resp, err := mapHTTPClient.Do(req)
	if err != nil {
		http.Error(w, "geocode upstream unavailable", http.StatusBadGateway)
		return
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 512*1024))
	if err != nil {
		http.Error(w, "geocode read error", http.StatusBadGateway)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.WriteHeader(resp.StatusCode)
	_, _ = w.Write(body)
}
