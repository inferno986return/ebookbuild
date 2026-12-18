package db

import "testing"

func TestStoreLifecycle(t *testing.T) {
	store, err := Open(":memory:")
	if err != nil {
		t.Fatalf("open in-memory db: %v", err)
	}
	defer store.Close()

	// Verify seeded defaults
	settings, err := store.GetSettings()
	if err != nil {
		t.Fatalf("get settings: %v", err)
	}
	if settings["accentColor"] != "#D31F26" {
		t.Fatalf("expected Motley Press accent #D31F26, got %q", settings["accentColor"])
	}

	fonts, err := store.ListFontLicenses()
	if err != nil {
		t.Fatalf("list fonts: %v", err)
	}
	if len(fonts) < 3 {
		t.Fatalf("expected seeded serif fonts, got %d", len(fonts))
	}

	// Upsert and retrieve a project
	p, err := store.UpsertProject(Project{
		Name:           "Sample Book",
		Path:           "/tmp/sample-book",
		Title:          "The Mark of St. Crispin",
		Author:         "Virginia Moriconi",
		WordCount:      45000,
		EstimatedPages: 180,
	})
	if err != nil {
		t.Fatalf("upsert project: %v", err)
	}
	if p.ID == 0 || p.TrimWidthIn != 5.0 || p.TrimHeightIn != 8.0 {
		t.Fatalf("unexpected project defaults: %+v", p)
	}

	// Add and update task
	task, err := store.AddTask(Task{
		ProjectID: p.ID,
		Title:     "Proofread Chapter 1",
		Category:  "proofing",
	})
	if err != nil {
		t.Fatalf("add task: %v", err)
	}
	if err := store.UpdateTaskStatus(task.ID, "done"); err != nil {
		t.Fatalf("update task status: %v", err)
	}
	tasks, err := store.ListTasks(p.ID)
	if err != nil || len(tasks) != 1 || tasks[0].Status != "done" {
		t.Fatalf("unexpected tasks: %+v (err=%v)", tasks, err)
	}

	// Record build
	rec, err := store.RecordBuild(BuildRecord{
		ProjectPath: p.Path,
		OutputFile:  "sample.epub",
		EpubVersion: "3.3",
		SizeBytes:   12345,
		SHA256:      "abc123",
	})
	if err != nil || rec.ID == 0 {
		t.Fatalf("record build failed: %+v err=%v", rec, err)
	}

	// Per-project annotations (red, yellow, blue, green) & custom dictionary
	ann, err := store.AddAnnotation(Annotation{
		ProjectPath:  p.Path,
		FileHref:     "OEBPS/chapter1.xhtml",
		SelectedText: "ancient invention",
		Note:         "Verify spelling of millennia",
		Color:        "red",
	})
	if err != nil || ann.ID == 0 {
		t.Fatalf("add annotation failed: %v", err)
	}
	if err := store.UpdateAnnotation(ann.ID, "Fixed!", "green", true); err != nil {
		t.Fatalf("update annotation failed: %v", err)
	}
	anns, err := store.ListAnnotations(p.Path)
	if err != nil || len(anns) != 1 || anns[0].Color != "green" || !anns[0].Resolved {
		t.Fatalf("unexpected annotations: %+v (err=%v)", anns, err)
	}
	if err := store.SaveCustomWord("zylon", "noun", "Codename of the ebookbuild project."); err != nil {
		t.Fatalf("save custom dictionary word failed: %v", err)
	}
	if entry, ok := store.LookupCustomWord("Zylon"); !ok || entry.Definition == "" {
		t.Fatalf("expected custom word lookup to succeed")
	}

	// Verify alphabetical & search filtering for persistent projects
	if _, err := store.UpsertProject(Project{Name: "alpha", Path: "/tmp/alpha", Title: "Alpha Anthology", Author: "Jane Doe"}); err != nil {
		t.Fatalf("upsert alpha: %v", err)
	}
	alphaList, err := store.ListProjectsFiltered("alpha_asc", "")
	if err != nil || len(alphaList) != 2 || alphaList[0].Title != "Alpha Anthology" {
		t.Fatalf("expected Alpha Anthology first in alpha_asc, got: %+v (err=%v)", alphaList, err)
	}
	searchList, err := store.ListProjectsFiltered("added_desc", "Crispin")
	if err != nil || len(searchList) != 1 || searchList[0].Title != "The Mark of St. Crispin" {
		t.Fatalf("expected Crispin search match, got: %+v (err=%v)", searchList, err)
	}
}
