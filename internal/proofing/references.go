package proofing

import (
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

// RenumberResult reports the rewritten content and diagnostics from re-numbering citations/footnotes.
type RenumberResult struct {
	Content          string   `json:"content"`
	CitationsUpdated int      `json:"citationsUpdated"`
	ReferencesFound  int      `json:"referencesFound"`
	OrphanCitations  []string `json:"orphanCitations,omitempty"`
	UnusedReferences []string `json:"unusedReferences,omitempty"`
	Summary          string   `json:"summary"`
}

var (
	// Matches Motley Press / EPUB bidirectional citation callouts:
	// <a id="cit-2" href="#ref-2"><sup>2</sup></a> or <a href="#ref-2" id="cit-2">2</a>
	reXHTMLCit = regexp.MustCompile(`(?is)<a\b([^>]*)\b(?:id\s*=\s*["'](cit|fnref)-([^"']+)["'][^>]*\bhref\s*=\s*["']#(ref|fn)-([^"']+)["']|href\s*=\s*["']#(ref|fn)-([^"']+)["'][^>]*\bid\s*=\s*["'](cit|fnref)-([^"']+)["'])([^>]*)>([\s\S]*?)</a>`)
	// Matches corresponding reference anchors at the bottom:
	// <a id="ref-2" href="#cit-2">2.</a> or <a id="fn-2" href="#fnref-2">2</a>
	reXHTMLRef = regexp.MustCompile(`(?is)<a\b([^>]*)\b(?:id\s*=\s*["'](ref|fn)-([^"']+)["'][^>]*\bhref\s*=\s*["']#(cit|fnref)-([^"']+)["']|href\s*=\s*["']#(cit|fnref)-([^"']+)["'][^>]*\bid\s*=\s*["'](ref|fn)-([^"']+)["'])([^>]*)>([\s\S]*?)</a>`)

	// Markdown footnotes: [^label] inline and [^label]: definition
	reMdFnDef = regexp.MustCompile(`(?m)^\[\^([^\]]+)\]:`)
	reMdFnRef = regexp.MustCompile(`\[\^([^\]]+)\]`)
)

// RenumberReferences sequentially re-numbers all citations and matching references (1..N)
// in either XHTML (<a id="cit-N" href="#ref-N"> / <a id="ref-N" href="#cit-N">) or Markdown ([^N]).
// Fixes gaps, duplicate citation IDs, and out-of-order references while flagging orphans.
func RenumberReferences(content, ext string) RenumberResult {
	lowExt := strings.ToLower(strings.TrimSpace(ext))
	if lowExt == ".md" || lowExt == ".markdown" {
		return renumberMarkdownFootnotes(content)
	}
	return renumberXHTMLCitations(content)
}

func renumberXHTMLCitations(content string) RenumberResult {
	matches := reXHTMLCit.FindAllStringSubmatchIndex(content, -1)
	if len(matches) == 0 {
		return RenumberResult{
			Content: content,
			Summary: "No <a id=\"cit-…\" href=\"#ref-…\"> or fnref/fn citations found in this file.",
		}
	}

	// Assign sequential numbers 1..N in reading order; map original ref key -> new number(s).
	// If two citations accidentally share the same ref key (e.g. duplicate cit-2 -> ref-2),
	// keep the first mapping for the ref target and give each citation a unique sequential id (cit-1, cit-2, ...).
	oldRefToNew := map[string]int{}
	newNum := 0
	var out strings.Builder
	last := 0
	citCount := 0

	for _, m := range matches {
		out.WriteString(content[last:m[0]])
		var citPrefix, refPrefix, oldRefID string
		if m[4] >= 0 {
			citPrefix = content[m[4]:m[5]]
			refPrefix = content[m[8]:m[9]]
			oldRefID = content[m[10]:m[11]]
		} else {
			refPrefix = content[m[12]:m[13]]
			oldRefID = content[m[14]:m[15]]
			citPrefix = content[m[16]:m[17]]
		}
		inner := content[m[22]:m[23]]

		newNum++
		citCount++
		targetNum := newNum
		if existing, ok := oldRefToNew[refPrefix+"-"+oldRefID]; ok {
			// Duplicate citation pointing at same ref-X: give unique cit-N id while pointing to the already-renumbered ref!
			targetNum = existing
		} else {
			oldRefToNew[refPrefix+"-"+oldRefID] = newNum
		}

		// Preserve <sup>...</sup> wrapper if originally present
		var newInner string
		if strings.Contains(strings.ToLower(inner), "<sup") {
			newInner = fmt.Sprintf("<sup>%d</sup>", targetNum)
		} else {
			newInner = strconv.Itoa(targetNum)
		}
		out.WriteString(fmt.Sprintf(`<a id="%s-%d" href="#%s-%d">%s</a>`, citPrefix, newNum, refPrefix, targetNum, newInner))
		last = m[1]
	}
	out.WriteString(content[last:])
	pass1 := out.String()

	// Pass 2: update matching bottom reference anchors (<a id="ref-X" href="#cit-X">X.</a>)
	refMatches := reXHTMLRef.FindAllStringSubmatchIndex(pass1, -1)
	matchedOldRefs := map[string]bool{}
	var unused []string
	var out2 strings.Builder
	last = 0
	refCount := 0
	nextExtra := newNum

	for _, m := range refMatches {
		out2.WriteString(pass1[last:m[0]])
		var refPrefix, oldRefID, citPrefix string
		if m[4] >= 0 {
			refPrefix = pass1[m[4]:m[5]]
			oldRefID = pass1[m[6]:m[7]]
			citPrefix = pass1[m[8]:m[9]]
		} else {
			citPrefix = pass1[m[12]:m[13]]
			refPrefix = pass1[m[16]:m[17]]
			oldRefID = pass1[m[18]:m[19]]
		}
		inner := pass1[m[22]:m[23]]
		key := refPrefix + "-" + oldRefID
		refCount++

		mapped, ok := oldRefToNew[key]
		if !ok {
			nextExtra++
			mapped = nextExtra
			unused = append(unused, key)
		} else {
			matchedOldRefs[key] = true
		}

		// Preserve trailing period if originally present (e.g. "1.")
		newInner := strconv.Itoa(mapped)
		if strings.Contains(inner, ".") {
			newInner += "."
		}
		out2.WriteString(fmt.Sprintf(`<a id="%s-%d" href="#%s-%d">%s</a>`, refPrefix, mapped, citPrefix, mapped, newInner))
		last = m[1]
	}
	out2.WriteString(pass1[last:])

	var orphans []string
	for k := range oldRefToNew {
		if !matchedOldRefs[k] {
			orphans = append(orphans, k)
		}
	}
	sort.Strings(orphans)
	sort.Strings(unused)

	summary := fmt.Sprintf("Renumbered %d citation(s) and %d reference anchor(s) sequentially (1–%d).", citCount, refCount, newNum)
	if len(orphans) > 0 {
		summary += fmt.Sprintf(" %d citation(s) missing matching bottom reference: %s.", len(orphans), strings.Join(orphans, ", "))
	}
	if len(unused) > 0 {
		summary += fmt.Sprintf(" %d unreferenced note(s): %s.", len(unused), strings.Join(unused, ", "))
	}
	return RenumberResult{
		Content:          out2.String(),
		CitationsUpdated: citCount,
		ReferencesFound:  refCount,
		OrphanCitations:  orphans,
		UnusedReferences: unused,
		Summary:          summary,
	}
}

func renumberMarkdownFootnotes(content string) RenumberResult {
	// Identify all inline [^id] references (excluding definitions at start of line `[^id]:`)
	defLocs := reMdFnDef.FindAllStringSubmatchIndex(content, -1)
	defStarts := make(map[int]bool, len(defLocs))
	for _, d := range defLocs {
		defStarts[d[0]] = true
	}

	allLocs := reMdFnRef.FindAllStringSubmatchIndex(content, -1)
	orderMap := map[string]int{}
	seq := 0
	for _, m := range allLocs {
		if defStarts[m[0]] {
			continue
		}
		label := content[m[2]:m[3]]
		if _, ok := orderMap[label]; !ok {
			seq++
			orderMap[label] = seq
		}
	}
	if seq == 0 {
		return RenumberResult{
			Content: content,
			Summary: "No Markdown [^footnote] callouts found in this file.",
		}
	}

	var out strings.Builder
	last := 0
	citCount := 0
	refCount := 0
	matchedDefs := map[string]bool{}
	var unused []string
	nextExtra := seq

	for _, m := range allLocs {
		out.WriteString(content[last:m[0]])
		label := content[m[2]:m[3]]
		isDef := defStarts[m[0]]
		n, ok := orderMap[label]
		if !ok {
			nextExtra++
			n = nextExtra
			orderMap[label] = n
			if isDef {
				unused = append(unused, label)
			}
		}
		if isDef {
			refCount++
			matchedDefs[label] = true
		} else {
			citCount++
		}
		out.WriteString(fmt.Sprintf("[^%d]", n))
		last = m[1]
	}
	out.WriteString(content[last:])

	var orphans []string
	for k := range orderMap {
		if !matchedDefs[k] {
			orphans = append(orphans, k)
		}
	}
	sort.Strings(orphans)
	sort.Strings(unused)

	return RenumberResult{
		Content:          out.String(),
		CitationsUpdated: citCount,
		ReferencesFound:  refCount,
		OrphanCitations:  orphans,
		UnusedReferences: unused,
		Summary:          fmt.Sprintf("Renumbered %d Markdown footnote callout(s) and %d definition(s) sequentially ([^1]–[^%d]).", citCount, refCount, seq),
	}
}
