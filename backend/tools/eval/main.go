
// Eval tool: tests the system in two modes.
//
// Folder mode (default): sends every email in the samples folder to
// the local server's /api/check endpoint and prints the results in
// one table, ready for comparison with samples/EXPECTED.md.
//
// JSON mode: reads a labeled dataset file (the emails field contains
// an array of records with id, label, subject, body, and category).
// It builds each email from its subject and body, sends it to the
// same server, compares the result with the true label, and prints
// a full accuracy summary.
//
// Usage (from the backend folder, with the server already running):
//
//	go run ./tools/eval
//	go run ./tools/eval -json ../../phishing_emails_200.json
//	go run ./tools/eval -samples ../../samples -url http://localhost:8080


package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"time"
)

// result matches the response fields printed by this tool.
type result struct {
	Verdict    string `json:"verdict"`
	Score      int    `json:"score"`
	Confidence int    `json:"confidence"`
	AIUsed     bool   `json:"aiUsed"`
}

// checkOne sends one email to the server and returns its verdict.
func checkOne(client *http.Client, base, email string) (result, error) {
	payload, _ := json.Marshal(map[string]string{"email": email})
	resp, err := client.Post(base+"/api/check", "application/json", bytes.NewReader(payload))
	if err != nil {
		return result{}, err
	}
	defer resp.Body.Close()
	var r result
	if err := json.NewDecoder(resp.Body).Decode(&r); err != nil {
		return result{}, err
	}
	return r, nil
}

// runFolder: original mode — text files, one email per file, no labels.
func runFolder(client *http.Client, base, dir string) {
	files, err := filepath.Glob(filepath.Join(dir, "*.txt"))
	if err != nil || len(files) == 0 {
		fmt.Fprintln(os.Stderr, "no samples found in", dir)
		os.Exit(1)
	}
	sort.Strings(files)

	fmt.Printf("%-32s %6s  %-11s %-8s %s\n", "FILE", "SCORE", "VERDICT", "AI USED", "CONFIDENCE")
	for _, f := range files {
		name := filepath.Base(f)
		body, err := os.ReadFile(f)
		if err != nil {
			fmt.Printf("%-32s ERROR reading: %v\n", name, err)
			continue
		}
		r, err := checkOne(client, base, string(body))
		if err != nil {
			fmt.Printf("%-32s ERROR calling API: %v\n", name, err)
			continue
		}
		fmt.Printf("%-32s %6d  %-11s %-8t %d%%\n", name, r.Score, r.Verdict, r.AIUsed, r.Confidence)
	}
}

// datasetFile and datasetEmail match the structure of the labeled dataset.
type datasetFile struct {
	Emails []datasetEmail `json:"emails"`
}

type datasetEmail struct {
	ID       string `json:"id"`
	Label    string `json:"label"` // legitimate | phishing
	Subject  string `json:"subject"`
	Body     string `json:"body"`
	Category string `json:"category"`
}

// strictOK checks exact labels:
// legitimate emails must be safe, and phishing emails must be
// classified as phishing, not just suspicious.
func strictOK(label, verdict string) bool {
	if label == "phishing" {
		return verdict == "phishing"
	}
	return verdict == "safe"
}

// runJSON: dataset mode — measures accuracy against the true labels.
// The summary shows two useful views: strict accuracy and a broader
// security view. Phishing is detected if marked suspicious or phishing.
// A legitimate email is flagged if its verdict is not safe.
func runJSON(client *http.Client, base, path string) {
	raw, err := os.ReadFile(path)
	if err != nil {
		fmt.Fprintln(os.Stderr, "cannot read dataset:", err)
		os.Exit(1)
	}
	var ds datasetFile
	if err := json.Unmarshal(raw, &ds); err != nil || len(ds.Emails) == 0 {
		fmt.Fprintln(os.Stderr, "no emails array found in", path)
		os.Exit(1)
	}

	var total, strictCorrect int
	var phishTotal, phishExact, phishFlagged, phishMissed int
	var legitTotal, legitSafe, legitSuspicious, legitPhishing int
	type catStat struct{ total, strict int }
	cats := map[string]*catStat{}
	var catOrder []string

	fmt.Printf("%-10s %-16s %-11s %6s  %-11s %-8s %5s  %s\n",
		"ID", "CATEGORY", "LABEL", "SCORE", "VERDICT", "AI USED", "CONF", "STRICT")
	for _, e := range ds.Emails {
		text := "Subject: " + e.Subject + "\n\n" + e.Body
		r, err := checkOne(client, base, text)
		if err != nil {
			fmt.Printf("%-10s ERROR calling API: %v\n", e.ID, err)
			continue
		}
		ok := strictOK(e.Label, r.Verdict)
		mark := "MISS"
		if ok {
			mark = "OK"
			strictCorrect++
		}
		total++
		cs := cats[e.Category]
		if cs == nil {
			cs = &catStat{}
			cats[e.Category] = cs
			catOrder = append(catOrder, e.Category)
		}
		cs.total++
		if ok {
			cs.strict++
		}
		if e.Label == "phishing" {
			phishTotal++
			switch r.Verdict {
			case "phishing":
				phishExact++
				phishFlagged++
			case "suspicious":
				phishFlagged++
			default:
				phishMissed++
			}
		} else {
			legitTotal++
			switch r.Verdict {
			case "safe":
				legitSafe++
			case "suspicious":
				legitSuspicious++
			default:
				legitPhishing++
			}
		}
		fmt.Printf("%-10s %-16s %-11s %6d  %-11s %-8t %4d%%  %s\n",
			e.ID, e.Category, e.Label, r.Score, r.Verdict, r.AIUsed, r.Confidence, mark)
	}

	fmt.Println()
	fmt.Println("SUMMARY")
	fmt.Printf("records scored: %d (phishing %d, legitimate %d)\n", total, phishTotal, legitTotal)
	if total > 0 {
		fmt.Printf("strict accuracy: %d/%d = %.1f%%\n", strictCorrect, total, 100*float64(strictCorrect)/float64(total))
	}
	if phishTotal > 0 {
		fmt.Printf("phishing detected (suspicious+phishing): %d/%d = %.1f%%  | exact phishing: %d  | missed as safe: %d\n",
			phishFlagged, phishTotal, 100*float64(phishFlagged)/float64(phishTotal), phishExact, phishMissed)
	}
	if legitTotal > 0 {
		fmt.Printf("legitimate passed as safe: %d/%d = %.1f%%  | flagged suspicious: %d  | flagged phishing: %d\n",
			legitSafe, legitTotal, 100*float64(legitSafe)/float64(legitTotal), legitSuspicious, legitPhishing)
	}
	fmt.Println("per-category (strict):")
	sort.Strings(catOrder)
	for _, name := range catOrder {
		cs := cats[name]
		fmt.Printf("  %-16s %d/%d\n", name, cs.strict, cs.total)
	}
}

func main() {
	dir := flag.String("samples", "../samples", "folder with .txt sample emails")
	base := flag.String("url", "http://localhost:8080", "backend base URL")
	jsonPath := flag.String("json", "", "labeled dataset JSON file (emails array) — switches to dataset mode")
	flag.Parse()

	client := &http.Client{Timeout: 60 * time.Second}
	if *jsonPath != "" {
		runJSON(client, *base, *jsonPath)
		return
	}
	runFolder(client, *base, *dir)
}
