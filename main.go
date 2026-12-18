package main

import (
	"embed"
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"

	"github.com/inferno986return/ebookbuild/internal/db"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	dbPath, err := db.DefaultDBPath()
	if err != nil {
		log.Fatalf("locate studio database: %v", err)
	}
	store, err := db.Open(dbPath)
	if err != nil {
		log.Fatalf("open studio database (%s): %v", dbPath, err)
	}

	app := NewApp(store)

	err = wails.Run(&options.App{
		Title:            "Ebookbuild Studio",
		Width:            1400,
		Height:           880,
		MinWidth:         960,
		MinHeight:        640,
		Frameless:        false,
		BackgroundColour: &options.RGBA{R: 30, G: 30, B: 30, A: 1},
		AssetServer: &assetserver.Options{
			Assets:  assets,
			Handler: app.ProjectMediaHandler(),
		},
		OnStartup:  app.startup,
		OnShutdown: app.shutdown,
		Bind: []any{
			app,
		},
		Windows: &windows.Options{
			WebviewIsTransparent: false,
			WindowIsTranslucent:  false,
			Theme:                windows.Dark,
		},
	})
	if err != nil {
		log.Fatalf("run Ebookbuild Studio: %v", err)
	}
}
