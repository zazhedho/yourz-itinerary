package router

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/gin-gonic/gin"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func TestNewRoutesRegistersHealthcheck(t *testing.T) {
	routes := NewRoutes()

	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/healthcheck", nil)
	routes.App.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestSessionRoutesSkipsWhenRedisUnavailable(t *testing.T) {
	routes := NewRoutes()
	routes.SessionRoutes()

	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/user/sessions", nil)
	routes.App.ServeHTTP(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected unregistered route to return 404, got %d", rec.Code)
	}
}

func newRouterDryRunDB(t *testing.T) *gorm.DB {
	t.Helper()
	sqlDB, _, err := sqlmock.New()
	if err != nil {
		t.Fatalf("sqlmock: %v", err)
	}
	t.Cleanup(func() { _ = sqlDB.Close() })

	db, err := gorm.Open(postgres.New(postgres.Config{Conn: sqlDB, PreferSimpleProtocol: true}), &gorm.Config{
		DryRun:                 true,
		SkipDefaultTransaction: true,
	})
	if err != nil {
		t.Fatalf("open gorm: %v", err)
	}
	return db
}

func TestRouteGroupsRegisterWithDryRunDB(t *testing.T) {
	routes := NewRoutes()
	routes.DB = newRouterDryRunDB(t)

	routes.UserRoutes()
	routes.RoleRoutes()
	routes.PermissionRoutes()
	routes.MenuRoutes()
	routes.AppConfigRoutes()
	routes.AuditRoutes()
	routes.LocationRoutes()
	routes.TripRoutes()
	routes.TripMemberRoutes()
	routes.TripInvitationRoutes()
	routes.ItineraryDayRoutes()
	routes.ItineraryItemRoutes()
	routes.WeatherRoutes()

	registered := map[string]bool{}
	for _, route := range routes.App.Routes() {
		registered[route.Method+" "+route.Path] = true
	}

	for _, want := range []string{
		"POST /api/user/register",
		"POST /api/user/login",
		"GET /api/roles",
		"GET /api/permissions",
		"GET /api/menus",
		"GET /api/configs",
		"GET /api/audits",
		"GET /api/location/province",
		"POST /api/location/sync",
		"POST /api/trips/:id/invitations",
		"GET /api/trips/:id/invitations",
		"POST /api/trips/:id/invitations/:invitation_id/resend",
		"DELETE /api/trips/:id/invitations/:invitation_id",
		"POST /api/invitations/preview",
		"POST /api/invitations/accept",
		"DELETE /api/trips/:id/leave",
		"DELETE /api/trips/:id/members/:member_id",
		"GET /api/itinerary-days/:id/weather",
	} {
		if !registered[want] {
			t.Fatalf("expected route %s to be registered", want)
		}
	}

	if registered["POST /api/trips/:id/members"] {
		t.Fatal("legacy add member route is still registered")
	}

	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/itinerary-days/550e8400-e29b-41d4-a716-446655440000/weather", nil)
	routes.App.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected weather route to require auth, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestInvitationRoutesProtectTokensAndRequireAuth(t *testing.T) {
	var logs bytes.Buffer
	writer := gin.DefaultWriter
	gin.DefaultWriter = &logs
	t.Cleanup(func() { gin.DefaultWriter = writer })

	routes := NewRoutes()
	routes.DB = newRouterDryRunDB(t)
	routes.TripInvitationRoutes()
	token := strings.Repeat("A", 43)
	rec := httptest.NewRecorder()
	req := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/api/invitations/preview", strings.NewReader(`{"token":"`+token+`"}`))
	req.Header.Set("Content-Type", "application/json")
	routes.App.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound || !strings.Contains(rec.Body.String(), "Invitation not found") {
		t.Fatalf("preview returned %d or an unexpected message, want 404 with a generic message", rec.Code)
	}
	if strings.Contains(logs.String(), token) {
		t.Fatal("preview token appeared in the access log")
	}

	for _, tc := range []struct{ method, path string }{
		{http.MethodPost, "/api/trips/550e8400-e29b-41d4-a716-446655440000/invitations"},
		{http.MethodGet, "/api/trips/550e8400-e29b-41d4-a716-446655440000/invitations"},
		{http.MethodPost, "/api/trips/550e8400-e29b-41d4-a716-446655440000/invitations/550e8400-e29b-41d4-a716-446655440001/resend"},
		{http.MethodDelete, "/api/trips/550e8400-e29b-41d4-a716-446655440000/invitations/550e8400-e29b-41d4-a716-446655440001"},
		{http.MethodPost, "/api/invitations/accept"},
	} {
		rec := httptest.NewRecorder()
		routes.App.ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), tc.method, tc.path, nil))
		if rec.Code != http.StatusUnauthorized {
			t.Errorf("%s %s returned %d, want 401", tc.method, tc.path, rec.Code)
		}
	}
}
