package db

import (
	"path/filepath"
	"testing"
)

func TestCRMPortfolioCRUDAndLiveMetrics(t *testing.T) {
	tmp := t.TempDir()
	store, err := Open(filepath.Join(tmp, "studio.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer store.Close()

	projPath := filepath.Join(tmp, "lilio")
	proj, err := store.UpsertProject(Project{
		Name:      "lilio",
		Path:      projPath,
		Title:     "Lilio",
		Author:    "Edith Alleyne Sinnotte",
		Publisher: "Motley Press",
		WordCount: 41250,
	})
	if err != nil {
		t.Fatalf("UpsertProject: %v", err)
	}
	_, _ = store.AddTask(Task{ProjectID: proj.ID, Title: "Proofread Ch 12", Status: "todo"})
	_, _ = store.AddTask(Task{ProjectID: proj.ID, Title: "Cover art", Status: "done"})
	_, _ = store.RecordBuild(BuildRecord{
		ProjectPath: projPath,
		OutputFile:  filepath.Join(projPath, "lilio.epub"),
		EpubVersion: "3.3",
		SizeBytes:   240000,
		ErrorsCount: 0,
	})

	saved, err := store.SaveCRMPortfolioItem(CRMPortfolioItem{
		Title:       "Lilio",
		Subtitle:    "A Bilingual English & Esperanto Edition",
		Author:      "Edith Alleyne Sinnotte",
		Imprint:     "Motley Press",
		Language:    "eo",
		Stage:       "typesetting",
		ISBNEpub:    "978-1-915555-01-4",
		RetailPrice: "£4.99 / £11.99",
		ProjectPath: projPath,
	})
	if err != nil || saved.ID <= 0 {
		t.Fatalf("SaveCRMPortfolioItem failed: id=%d err=%v", saved.ID, err)
	}

	list, err := store.ListCRMPortfolio()
	if err != nil || len(list) != 1 || list[0].Title != "Lilio" {
		t.Fatalf("ListCRMPortfolio unexpected: %+v err=%v", list, err)
	}

	found, err := store.FindCRMPortfolioByProjectPath(projPath)
	if err != nil || found == nil || found.ID != saved.ID {
		t.Fatalf("FindCRMPortfolioByProjectPath failed: %+v err=%v", found, err)
	}

	metrics := store.GetProjectDevMetrics(projPath)
	if metrics.WordCount != 41250 || metrics.OpenTasks != 1 || metrics.DoneTasks != 1 || metrics.TotalBuilds != 1 || metrics.LastBuildStatus != "ok" {
		t.Fatalf("GetProjectDevMetrics unexpected: %+v", metrics)
	}

	if err := store.DeleteCRMPortfolioItem(saved.ID); err != nil {
		t.Fatalf("DeleteCRMPortfolioItem: %v", err)
	}
	list2, _ := store.ListCRMPortfolio()
	if len(list2) != 0 {
		t.Fatalf("expected 0 portfolio items after delete, got %d", len(list2))
	}
}
