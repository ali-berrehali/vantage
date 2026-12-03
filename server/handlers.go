// HTTP handlers.

package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"reflect"
	"strconv"
	"strings"
)

// writeJSON encodes v as JSON with the right content type.
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func handleHealth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed,
			map[string]string{"error": "method not allowed"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// listResponse mirrors the TypeScript ListResult<T> shape.
type listResponse[T any] struct {
	Items    []T `json:"items"`
	Total    int `json:"total"`
	Page     int `json:"page"`
	PageSize int `json:"pageSize"`
}

// listHandler serves one collection with the TypeScript provider's
// list semantics: ?search= (case-insensitive substring across string
// fields) and ?limit= / ?offset= pagination.
func listHandler[T any](rows []T) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			writeJSON(w, http.StatusMethodNotAllowed,
				map[string]string{"error": "method not allowed"})
			return
		}
		items := rows
		if search := r.URL.Query().Get("search"); search != "" {
			items = filterBySearch(items, search)
		}
		total := len(items)
		limit, offset, err := parsePagination(r)
		if err != nil {
			writeJSON(w, http.StatusBadRequest,
				map[string]string{"error": err.Error()})
			return
		}
		if offset > total {
			offset = total
		}
		if limit < 0 {
			limit = total - offset
		}
		end := offset + limit
		if end > total {
			end = total
		}
		page := 1
		if limit > 0 {
			page = offset/limit + 1
		}
		writeJSON(w, http.StatusOK, listResponse[T]{
			Items:    items[offset:end],
			Total:    total,
			Page:     page,
			PageSize: limit,
		})
	}
}

// filterBySearch keeps rows where any string field contains the
// needle (case-insensitive), mirroring matchesSearch in the
// TypeScript provider.
func filterBySearch[T any](rows []T, needle string) []T {
	needle = strings.ToLower(needle)
	kept := make([]T, 0, len(rows))
	for _, row := range rows {
		if recordMatches(row, needle) {
			kept = append(kept, row)
		}
	}
	return kept
}

func recordMatches(row any, needle string) bool {
	value := reflect.ValueOf(row)
	if value.Kind() == reflect.Pointer {
		value = value.Elem()
	}
	if value.Kind() != reflect.Struct {
		return false
	}
	for i := 0; i < value.NumField(); i++ {
		field := value.Field(i)
		switch field.Kind() {
		case reflect.String:
			if strings.Contains(strings.ToLower(field.String()), needle) {
				return true
			}
		case reflect.Slice:
			for j := 0; j < field.Len(); j++ {
				elem := field.Index(j)
				if elem.Kind() == reflect.String &&
					strings.Contains(strings.ToLower(elem.String()), needle) {
					return true
				}
			}
		}
	}
	return false
}

// parsePagination reads ?limit= (default: all rows) and ?offset=
// (default 0). Negative values and non-numbers are rejected.
func parsePagination(r *http.Request) (limit, offset int, err error) {
	query := r.URL.Query()
	limit = -1
	if raw := query.Get("limit"); raw != "" {
		limit, err = strconv.Atoi(raw)
		if err != nil || limit < 0 {
			return 0, 0, fmt.Errorf("limit must be a non-negative integer")
		}
	}
	offset = 0
	if raw := query.Get("offset"); raw != "" {
		offset, err = strconv.Atoi(raw)
		if err != nil || offset < 0 {
			return 0, 0, fmt.Errorf("offset must be a non-negative integer")
		}
	}
	return limit, offset, nil
}

// handleAnalytics serves the pre-computed analytics response.
func handleAnalytics(store *Dataset) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			writeJSON(w, http.StatusMethodNotAllowed,
				map[string]string{"error": "method not allowed"})
			return
		}
		writeJSON(w, http.StatusOK, ComputeAnalytics(store))
	}
}
