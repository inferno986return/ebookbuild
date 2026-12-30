package db

import (
	"strings"
	"time"
)

// WritingGoal stores Atticus-style manuscript word-count goals per project in SQLite.
type WritingGoal struct {
	ProjectPath string `json:"projectPath"`
	TargetWords int    `json:"targetWords"`
	DailyTarget int    `json:"dailyTarget"`
	Deadline    string `json:"deadline"`
	Notes       string `json:"notes"`
	UpdatedAt   string `json:"updatedAt"`
}

// WritingSession tracks daily word-count snapshots for streaks & progress charts.
type WritingSession struct {
	ID           int64  `json:"id"`
	ProjectPath  string `json:"projectPath"`
	SessionDate  string `json:"sessionDate"` // YYYY-MM-DD
	WordsWritten int    `json:"wordsWritten"`
	TotalWords   int    `json:"totalWords"`
	UpdatedAt    string `json:"updatedAt"`
}

func (s *Store) migrateWritingGoals() error {
	schema := `
CREATE TABLE IF NOT EXISTS writing_goals (
	project_path TEXT PRIMARY KEY,
	target_words INTEGER NOT NULL DEFAULT 50000,
	daily_target INTEGER NOT NULL DEFAULT 1000,
	deadline TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS writing_sessions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL,
	session_date TEXT NOT NULL,
	words_written INTEGER NOT NULL DEFAULT 0,
	total_words INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL,
	UNIQUE(project_path, session_date)
);
CREATE INDEX IF NOT EXISTS idx_ws_proj_date ON writing_sessions(project_path, session_date);
`
	_, err := s.db.Exec(schema)
	return err
}

func (s *Store) GetWritingGoal(projectPath string) (WritingGoal, error) {
	key := strings.TrimSpace(projectPath)
	g := WritingGoal{
		ProjectPath: key,
		TargetWords: 50000,
		DailyTarget: 1000,
	}
	if key == "" {
		return g, nil
	}
	err := s.db.QueryRow(
		`SELECT project_path, target_words, daily_target, deadline, notes, updated_at FROM writing_goals WHERE project_path = ?`,
		key,
	).Scan(&g.ProjectPath, &g.TargetWords, &g.DailyTarget, &g.Deadline, &g.Notes, &g.UpdatedAt)
	if err != nil {
		return g, nil
	}
	return g, nil
}

func (s *Store) SaveWritingGoal(g WritingGoal) (WritingGoal, error) {
	g.ProjectPath = strings.TrimSpace(g.ProjectPath)
	if g.TargetWords < 500 {
		g.TargetWords = 500
	}
	if g.DailyTarget < 50 {
		g.DailyTarget = 50
	}
	g.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(
		`INSERT INTO writing_goals (project_path, target_words, daily_target, deadline, notes, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?)
		 ON CONFLICT(project_path) DO UPDATE SET
		   target_words = excluded.target_words,
		   daily_target = excluded.daily_target,
		   deadline = excluded.deadline,
		   notes = excluded.notes,
		   updated_at = excluded.updated_at`,
		g.ProjectPath, g.TargetWords, g.DailyTarget, strings.TrimSpace(g.Deadline), strings.TrimSpace(g.Notes), g.UpdatedAt,
	)
	return g, err
}

func (s *Store) LogWritingSession(projectPath string, totalWords, wordsWritten int) (WritingSession, error) {
	key := strings.TrimSpace(projectPath)
	today := time.Now().Format("2006-01-02")
	now := time.Now().UTC().Format(time.RFC3339)
	if wordsWritten < 0 {
		wordsWritten = 0
	}
	if totalWords < 0 {
		totalWords = 0
	}
	// If wordsWritten wasn't explicitly provided, compute delta against the most recent prior day's total
	if wordsWritten == 0 && totalWords > 0 {
		var prevTotal int
		if err := s.db.QueryRow(
			`SELECT total_words FROM writing_sessions WHERE project_path = ? AND session_date < ? ORDER BY session_date DESC LIMIT 1`,
			key, today,
		).Scan(&prevTotal); err == nil && totalWords > prevTotal {
			wordsWritten = totalWords - prevTotal
		}
	}
	_, err := s.db.Exec(
		`INSERT INTO writing_sessions (project_path, session_date, words_written, total_words, updated_at)
		 VALUES (?, ?, ?, ?, ?)
		 ON CONFLICT(project_path, session_date) DO UPDATE SET
		   words_written = CASE WHEN excluded.words_written > writing_sessions.words_written THEN excluded.words_written ELSE writing_sessions.words_written END,
		   total_words = excluded.total_words,
		   updated_at = excluded.updated_at`,
		key, today, wordsWritten, totalWords, now,
	)
	ws := WritingSession{
		ProjectPath:  key,
		SessionDate:  today,
		WordsWritten: wordsWritten,
		TotalWords:   totalWords,
		UpdatedAt:    now,
	}
	return ws, err
}

func (s *Store) ListWritingSessions(projectPath string, limit int) ([]WritingSession, error) {
	if limit <= 0 || limit > 90 {
		limit = 30
	}
	rows, err := s.db.Query(
		`SELECT id, project_path, session_date, words_written, total_words, updated_at
		 FROM writing_sessions WHERE project_path = ? ORDER BY session_date DESC LIMIT ?`,
		strings.TrimSpace(projectPath), limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WritingSession, 0, 16)
	for rows.Next() {
		var ws WritingSession
		if rows.Scan(&ws.ID, &ws.ProjectPath, &ws.SessionDate, &ws.WordsWritten, &ws.TotalWords, &ws.UpdatedAt) == nil {
			out = append(out, ws)
		}
	}
	return out, nil
}
