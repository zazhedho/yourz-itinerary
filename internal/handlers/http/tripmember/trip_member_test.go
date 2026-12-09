package handlertripmember

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"yourz-itinerary/internal/authscope"
	"yourz-itinerary/internal/dto"
	serviceshared "yourz-itinerary/internal/services/shared"
	servicetripmember "yourz-itinerary/internal/services/tripmember"
	"yourz-itinerary/utils"

	"github.com/gin-gonic/gin"
)

type tripMemberServiceMock struct {
	member dto.TripMemberResponse
	err    error
}

func (m *tripMemberServiceMock) UpdateMemberRole(ctx context.Context, userId, tripId, memberId string, req dto.UpdateTripMemberRoleRequest) (dto.TripMemberResponse, error) {
	return m.member, m.err
}
func (m *tripMemberServiceMock) RemoveMember(ctx context.Context, userId, tripId, memberId string) error {
	return m.err
}
func (m *tripMemberServiceMock) LeaveTrip(ctx context.Context, userId, tripId string) error {
	return m.err
}

func performTripMemberRequest(method, routePath, requestPath string, body interface{}, handler gin.HandlerFunc, authData map[string]interface{}) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Handle(method, routePath, func(ctx *gin.Context) {
		if authData != nil {
			ctx.Set(utils.CtxKeyAuthData, authData)
			ctx.Request = ctx.Request.WithContext(authscope.WithContext(ctx.Request.Context(), authscope.NewFromClaims(authData, nil)))
		}
		handler(ctx)
	})
	var reader *bytes.Reader
	if body == nil {
		reader = bytes.NewReader(nil)
	} else {
		raw, _ := json.Marshal(body)
		reader = bytes.NewReader(raw)
	}
	req := httptest.NewRequest(method, requestPath, reader)
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	return rec
}

func authClaims(userID, username, role string) map[string]interface{} {
	return map[string]interface{}{
		"user_id":  userID,
		"username": username,
		"role":     role,
	}
}

func TestTripMemberOwnerLeaveBadRequest(t *testing.T) {
	handler := NewTripMemberHandler(&tripMemberServiceMock{
		err: servicetripmember.ErrOwnerLeave,
	})
	rec := performTripMemberRequest(http.MethodDelete, "/api/trips/:id/leave", "/api/trips/550e8400-e29b-41d4-a716-446655440000/leave",
		nil, handler.LeaveTrip,
		authClaims("u-1", "alice", "member"),
	)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestTripMemberMutationAndErrorMappings(t *testing.T) {
	validTrip := "/api/trips/550e8400-e29b-41d4-a716-446655440000"
	validMember := validTrip + "/members/member-1"
	for _, tc := range []struct {
		name string
		err  error
		want int
	}{
		{"member missing", servicetripmember.ErrMemberNotFound, http.StatusNotFound},
		{"trip missing", serviceshared.ErrTripNotFound, http.StatusNotFound},
		{"owner remove", servicetripmember.ErrOwnerRemove, http.StatusBadRequest},
		{"owner leave", servicetripmember.ErrOwnerLeave, http.StatusBadRequest},
		{"owner role", servicetripmember.ErrOwnerRoleChange, http.StatusBadRequest},
		{"internal", errors.New("failed"), http.StatusInternalServerError},
	} {
		t.Run(tc.name, func(t *testing.T) {
			handler := NewTripMemberHandler(&tripMemberServiceMock{err: tc.err})
			rec := performTripMemberRequest(http.MethodPut, "/api/trips/:id/members/:member_id", validMember, dto.UpdateTripMemberRoleRequest{Role: "viewer"}, handler.UpdateMemberRole, authClaims("u-1", "alice", "member"))
			if rec.Code != tc.want {
				t.Fatalf("got %d want %d: %s", rec.Code, tc.want, rec.Body.String())
			}
		})
	}

	handler := NewTripMemberHandler(&tripMemberServiceMock{member: dto.TripMemberResponse{Id: "member-1", Role: "editor"}})
	if rec := performTripMemberRequest(http.MethodPut, "/api/trips/:id/members/:member_id", validMember, dto.UpdateTripMemberRoleRequest{Role: "editor"}, handler.UpdateMemberRole, authClaims("u-1", "alice", "member")); rec.Code != http.StatusOK {
		t.Fatalf("update status=%d", rec.Code)
	}
	if rec := performTripMemberRequest(http.MethodDelete, "/api/trips/:id/members/:member_id", validMember, nil, handler.RemoveMember, authClaims("u-1", "alice", "member")); rec.Code != http.StatusOK {
		t.Fatalf("remove status=%d", rec.Code)
	}
	if rec := performTripMemberRequest(http.MethodDelete, "/api/trips/:id/leave", validTrip+"/leave", nil, handler.LeaveTrip, authClaims("u-1", "alice", "member")); rec.Code != http.StatusOK {
		t.Fatalf("leave status=%d", rec.Code)
	}
	if rec := performTripMemberRequest(http.MethodPut, "/api/trips/:id/members", validTrip+"/members", dto.UpdateTripMemberRoleRequest{Role: "viewer"}, handler.UpdateMemberRole, authClaims("u-1", "alice", "member")); rec.Code != http.StatusBadRequest {
		t.Fatalf("missing member status=%d", rec.Code)
	}
	if rec := performTripMemberRequest(http.MethodPut, "/api/trips/:id/members/:member_id", validMember, "invalid", handler.UpdateMemberRole, authClaims("u-1", "alice", "member")); rec.Code != http.StatusBadRequest {
		t.Fatalf("invalid JSON status=%d", rec.Code)
	}
}
