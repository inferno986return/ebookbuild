package main

import (
	"embed"
	"log"
	"os"
	"path/filepath"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"

	"github.com/inferno986return/ebookbuild/internal/db"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	enableWindowsDPIAwareness()

	dbPath, err := db.DefaultDBPath()
	if err != nil {
		log.Fatalf("locate studio database: %v", err)
	}
	portableMode := false
	if exe, eerr := os.Executable(); eerr == nil {
		exeDir := filepath.Dir(exe)
		portDB := filepath.Join(exeDir, "studio.db")
		portFlag := filepath.Join(exeDir, "portable.txt")
		if _, err1 := os.Stat(portDB); err1 == nil {
			dbPath = portDB
			portableMode = true
		} else if _, err2 := os.Stat(portFlag); err2 == nil {
			dbPath = portDB
			portableMode = true
		}
	}

	// Write startup diagnostics to studio.log alongside studio.db so GUI launches never fail silently
	logPath := filepath.Join(filepath.Dir(dbPath), "studio.log")
	if lf, lerr := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644); lerr == nil {
		log.SetOutput(lf)
		defer lf.Close()
	}

	store, err := db.Open(dbPath)
	if err != nil {
		log.Fatalf("open studio database (%s): %v", dbPath, err)
	}

	app := NewApp(store)
	app.portableMode = portableMode
	for _, arg := range os.Args[1:] {
		if arg == "" || arg[0] == '-' {
			continue
		}
		if st, serr := os.Stat(arg); serr == nil && !st.IsDir() {
			if abs, aerr := filepath.Abs(arg); aerr == nil {
				app.startupFiles = append(app.startupFiles, abs)
			}
		}
	}

	// Read saved theme synchronously before window creation (<1ms) so frame 0 opens with the exact chosen colour scheme!
	initialTheme := "motley-dark"
	if settings, serr := store.GetSettings(); serr == nil {
		if t := settings["theme"]; t != "" {
			initialTheme = t
		}
	}
	app.initialTheme = initialTheme
	bg := &options.RGBA{R: 30, G: 30, B: 30, A: 1}
	winTheme := windows.Dark
	switch initialTheme {
	case "motley-light":
		bg = &options.RGBA{R: 255, G: 255, B: 255, A: 1}
		winTheme = windows.Light
	case "alucard":
		bg = &options.RGBA{R: 255, G: 254, B: 248, A: 1}
		winTheme = windows.Light
	case "solarized-light":
		bg = &options.RGBA{R: 253, G: 246, B: 227, A: 1}
		winTheme = windows.Light
	case "dracula":
		bg = &options.RGBA{R: 40, G: 42, B: 54, A: 1}
	case "solarized-dark":
		bg = &options.RGBA{R: 0, G: 43, B: 54, A: 1}
	}

	err = wails.Run(&options.App{
		Title:            "Ebookbuild Studio",
		Width:            1240,
		Height:           780,
		MinWidth:         880,
		MinHeight:        560,
		Frameless:        false,
		BackgroundColour: bg,
		AssetServer: &assetserver.Options{
			Assets:  assets,
			Handler: app.projectMediaHandler(),
		},
		OnStartup:  app.startup,
		OnDomReady: app.domReady,
		OnShutdown: app.shutdown,
		Bind: []any{
			app,
		},
		Windows: &windows.Options{
			WebviewIsTransparent: false,
			WindowIsTranslucent:  false,
			Theme:                winTheme,
		},
	})
	if err != nil {
		log.Fatalf("run Ebookbuild Studio: %v", err)
	}
}
