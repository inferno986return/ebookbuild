package main

import (
	"context"
	"encoding/json"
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

// GeocodeResult is a normalized place search hit returned by GeocodeMapPlace (Nominatim + Komoot Photon fallback).
type GeocodeResult struct {
	Lat    float64 `json:"lat"`
	Lng    float64 `json:"lng"`
	Label  string  `json:"label"`
	Type   string  `json:"type,omitempty"`
	Source string  `json:"source,omitempty"`
}

type cachedGeocode struct {
	results  []GeocodeResult
	storedAt time.Time
}

var (
	mapHTTPClient   = &http.Client{Timeout: 12 * time.Second}
	mapTileMu       sync.RWMutex
	mapTileCache    = map[string]cachedTile{}
	mapGeocodeMu    sync.RWMutex
	mapGeocodeCache = map[string]cachedGeocode{}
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

// GeocodeMapPlace searches OpenStreetMap Nominatim (with automatic Komoot Photon OSM fallback)
// directly from Go via Wails RPC — immune to WebView2 fetch/CORS/query-string quirks.
func (a *App) GeocodeMapPlace(query string) ([]GeocodeResult, error) {
	q := strings.TrimSpace(query)
	if q == "" {
		return []GeocodeResult{}, nil
	}
	cacheKey := strings.ToLower(q)
	mapGeocodeMu.RLock()
	if hit, ok := mapGeocodeCache[cacheKey]; ok && time.Since(hit.storedAt) < 12*time.Hour {
		mapGeocodeMu.RUnlock()
		return hit.results, nil
	}
	mapGeocodeMu.RUnlock()

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// 1) Primary: OpenStreetMap Nominatim
	results, nomErr := geocodeViaNominatim(ctx, q)
	if len(results) == 0 {
		// 2) Fallback: Komoot Photon (OSM-backed, free, no API key required)
		if photonRes, perr := geocodeViaPhoton(ctx, q); perr == nil && len(photonRes) > 0 {
			results = photonRes
			nomErr = nil
		} else if nomErr == nil && perr != nil {
			nomErr = perr
		}
	}
	if len(results) > 0 {
		mapGeocodeMu.Lock()
		if len(mapGeocodeCache) > 300 {
			mapGeocodeCache = map[string]cachedGeocode{}
		}
		mapGeocodeCache[cacheKey] = cachedGeocode{results: results, storedAt: time.Now()}
		mapGeocodeMu.Unlock()
		return results, nil
	}
	if nomErr != nil {
		return nil, nomErr
	}
	return []GeocodeResult{}, nil
}

func geocodeViaNominatim(ctx context.Context, q string) ([]GeocodeResult, error) {
	upstream := "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=" + url.QueryEscape(q)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, upstream, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", studioMapUserAgent)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Accept-Language", "en-GB,en;q=0.9")
	req.Header.Set("Referer", "https://github.com/inferno986return/ebookbuild")

	resp, err := mapHTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("nominatim HTTP %d", resp.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 512*1024))
	if err != nil {
		return nil, err
	}
	var raw []struct {
		Lat         string `json:"lat"`
		Lon         string `json:"lon"`
		DisplayName string `json:"display_name"`
		Type        string `json:"type"`
	}
	if err := json.Unmarshal(body, &raw); err != nil {
		return nil, err
	}
	out := make([]GeocodeResult, 0, len(raw))
	for _, r := range raw {
		lat, e1 := strconv.ParseFloat(r.Lat, 64)
		lng, e2 := strconv.ParseFloat(r.Lon, 64)
		if e1 != nil || e2 != nil {
			continue
		}
		out = append(out, GeocodeResult{
			Lat:    lat,
			Lng:    lng,
			Label:  strings.TrimSpace(r.DisplayName),
			Type:   r.Type,
			Source: "OSM Nominatim",
		})
	}
	return out, nil
}

func geocodeViaPhoton(ctx context.Context, q string) ([]GeocodeResult, error) {
	upstream := "https://photon.komoot.io/api/?limit=5&q=" + url.QueryEscape(q)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, upstream, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", studioMapUserAgent)
	req.Header.Set("Accept", "application/json")

	resp, err := mapHTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("photon HTTP %d", resp.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 512*1024))
	if err != nil {
		return nil, err
	}
	var payload struct {
		Features []struct {
			Geometry struct {
				Coordinates []float64 `json:"coordinates"` // [lon, lat]
			} `json:"geometry"`
			Properties struct {
				Name     string `json:"name"`
				Street   string `json:"street"`
				HouseNum string `json:"housenumber"`
				City     string `json:"city"`
				State    string `json:"state"`
				Country  string `json:"country"`
				OSMVal   string `json:"osm_value"`
			} `json:"properties"`
		} `json:"features"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return nil, err
	}
	out := make([]GeocodeResult, 0, len(payload.Features))
	for _, f := range payload.Features {
		if len(f.Geometry.Coordinates) < 2 {
			continue
		}
		lng, lat := f.Geometry.Coordinates[0], f.Geometry.Coordinates[1]
		p := f.Properties
		var parts []string
		if p.Name != "" {
			parts = append(parts, p.Name)
		}
		streetLine := strings.TrimSpace(strings.TrimSpace(p.HouseNum+" "+p.Street))
		if streetLine != "" && streetLine != p.Name {
			parts = append(parts, streetLine)
		}
		if p.City != "" && p.City != p.Name {
			parts = append(parts, p.City)
		}
		if p.State != "" && p.State != p.City {
			parts = append(parts, p.State)
		}
		if p.Country != "" {
			parts = append(parts, p.Country)
		}
		label := strings.Join(parts, ", ")
		if label == "" {
			label = fmt.Sprintf("%.5f, %.5f", lat, lng)
		}
		out = append(out, GeocodeResult{
			Lat:    lat,
			Lng:    lng,
			Label:  label,
			Type:   p.OSMVal,
			Source: "OSM Photon",
		})
	}
	return out, nil
}

// serveMapGeocodeProxy proxies OpenStreetMap Nominatim/Photon search over HTTP as well.
// Route: /map-geocode?q=...
func (a *App) serveMapGeocodeProxy(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		http.Error(w, "missing query", http.StatusBadRequest)
		return
	}
	results, err := a.GeocodeMapPlace(q)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadGateway)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	_ = json.NewEncoder(w).Encode(results)
}
