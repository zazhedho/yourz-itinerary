package handlertripinvitation

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"yourz-itinerary/internal/authscope"
	domainaudit "yourz-itinerary/internal/domain/audit"
	"yourz-itinerary/internal/dto"
	interfaceaudit "yourz-itinerary/internal/interfaces/audit"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	serviceshared "yourz-itinerary/internal/services/shared"
	servicetripinvitation "yourz-itinerary/internal/services/tripinvitation"

	"github.com/gin-gonic/gin"
)

const (
	tripUUID       = "550e8400-e29b-41d4-a716-446655440000"
	invitationUUID = "550e8400-e29b-41d4-a716-446655440001"
)

type invitationServiceStub struct {
	interfacetripinvitation.ServiceTripInvitationInterface
	invitation dto.InvitationResponse
	accepted   dto.AcceptInvitationResponse
	preview    dto.InvitationPreview
	token      string
	err        error
}

func (s *invitationServiceStub) Create(context.Context, string, string, dto.CreateInvitationRequest) (dto.InvitationResponse, error) {
	return s.invitation, s.err
}

func (s *invitationServiceStub) Resend(context.Context, string, string, string) (dto.InvitationResponse, error) {
	return s.invitation, s.err
}

func (s *invitationServiceStub) Revoke(context.Context, string, string, string) error {
	return s.err
}

func (s *invitationServiceStub) Accept(context.Context, string, string) (dto.AcceptInvitationResponse, error) {
	return s.accepted, s.err
}

func (s *invitationServiceStub) Preview(_ context.Context, token string) (dto.InvitationPreview, error) {
	s.token = token
	return s.preview, s.err
}

type auditServiceStub struct {
	interfaceaudit.ServiceAuditInterface
	events []domainaudit.AuditEvent
}

func (s *auditServiceStub) Store(_ context.Context, event domainaudit.AuditEvent) error {
	s.events = append(s.events, event)
	return nil
}

func performInvitationRequest(t *testing.T, method, route, path, body string, handler gin.HandlerFunc) *httptest.ResponseRecorder {
	t.Helper()
	gin.SetMode(gin.TestMode)
	app := gin.New()
	app.Handle(method, route, handler)
	req := httptest.NewRequestWithContext(t.Context(), method, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req = req.WithContext(authscope.WithContext(req.Context(), authscope.New("user-1", "Alice", "member", nil)))
	rec := httptest.NewRecorder()
	app.ServeHTTP(rec, req)
	return rec
}

func TestInvitationCreateErrorStatus(t *testing.T) {
	for _, tc := range []struct {
		err    error
		status int
	}{
		{serviceshared.ErrAccessDenied, http.StatusForbidden},
		{serviceshared.ErrTripNotFound, http.StatusNotFound},
		{servicetripinvitation.ErrSelfInvite, http.StatusBadRequest},
		{servicetripinvitation.ErrInvalidEmail, http.StatusBadRequest},
		{servicetripinvitation.ErrInvalidRole, http.StatusBadRequest},
		{servicetripinvitation.ErrMemberExists, http.StatusConflict},
		{servicetripinvitation.ErrResendCooldown, http.StatusTooManyRequests},
		{servicetripinvitation.ErrPendingLimit, http.StatusTooManyRequests},
		{servicetripinvitation.ErrSendLimit, http.StatusTooManyRequests},
		{servicetripinvitation.ErrInvitationDeliveryFailed, http.StatusBadGateway},
		{servicetripinvitation.ErrInvitationNotConfigured, http.StatusServiceUnavailable},
		{errors.New("internal error"), http.StatusInternalServerError},
	} {
		t.Run(tc.err.Error(), func(t *testing.T) {
			handler := NewTripInvitationHandler(&invitationServiceStub{err: tc.err}, nil)
			rec := performInvitationRequest(t, http.MethodPost, "/api/trips/:id/invitations", "/api/trips/"+tripUUID+"/invitations", `{"email":" a@example.com ","role":"editor"}`, handler.Create)
			if rec.Code != tc.status || !strings.Contains(rec.Body.String(), `"status":false`) {
				t.Fatalf("status=%d want=%d: %s", rec.Code, tc.status, rec.Body.String())
			}
		})
	}
}

func TestInvitationAcceptStatus(t *testing.T) {
	for _, tc := range []struct {
		err    error
		status int
	}{
		{servicetripinvitation.ErrInvitationNotFound, http.StatusNotFound},
		{servicetripinvitation.ErrInvitationExpired, http.StatusGone},
		{servicetripinvitation.ErrEmailMismatch, http.StatusForbidden},
	} {
		t.Run(tc.err.Error(), func(t *testing.T) {
			const path = "/api/invitations/accept"
			handler := NewTripInvitationHandler(&invitationServiceStub{err: tc.err}, nil)
			rec := performInvitationRequest(t, http.MethodPost, path, path, `{"token":"secret-test-token"}`, handler.Accept)
			if rec.Code != tc.status || strings.Contains(rec.Body.String(), "secret-test-token") {
				t.Fatalf("accept status=%d want=%d", rec.Code, tc.status)
			}
		})
	}
}

func TestInvitationPreviewOnlyReturnsPublicFields(t *testing.T) {
	const path = "/api/invitations/preview"
	const token = "preview-test-token"
	stub := &invitationServiceStub{preview: dto.InvitationPreview{
		TripTitle: "Trip", InviterName: "Alice", Role: "editor", EmailHint: "p***@example.com",
	}}
	handler := NewTripInvitationHandler(stub, nil)
	rec := performInvitationRequest(t, http.MethodPost, path, path, `{"token":"`+token+`"}`, handler.Preview)
	if rec.Code != http.StatusOK || stub.token != token || strings.Contains(rec.Body.String(), token) {
		t.Fatal("preview failed to pass the token privately")
	}
	var envelope struct {
		Data map[string]any
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &envelope); err != nil || len(envelope.Data) != 5 ||
		envelope.Data["trip_title"] != "Trip" || envelope.Data["inviter_name"] != "Alice" ||
		envelope.Data["role"] != "editor" || envelope.Data["email_hint"] != "p***@example.com" || envelope.Data["expired"] != false {
		t.Fatal("preview returned unexpected fields")
	}
}

func TestInvitationPreviewRequiresToken(t *testing.T) {
	const path = "/api/invitations/preview"
	handler := NewTripInvitationHandler(nil, nil)
	for _, body := range []string{`{}`, `{"token":""}`, `{"token":`} {
		rec := performInvitationRequest(t, http.MethodPost, path, path, body, handler.Preview)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("preview with body %q returned %d, want 400", body, rec.Code)
		}
	}
}

func TestInvitationMutationAudit(t *testing.T) {
	stub := &invitationServiceStub{invitation: dto.InvitationResponse{Id: invitationUUID, TripId: tripUUID}}
	audit := &auditServiceStub{}
	h := NewTripInvitationHandler(stub, audit)
	route := "/api/trips/:id/invitations"
	path := "/api/trips/" + tripUUID + "/invitations"
	body := `{"email":"a@example.com","role":"editor"}`
	rec := performInvitationRequest(t, http.MethodPost, route, path, body, h.Create)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create status=%d", rec.Code)
	}
	stub.invitation.Resent = true
	rec = performInvitationRequest(t, http.MethodPost, route, path, body, h.Create)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create from pending status=%d", rec.Code)
	}
	rec = performInvitationRequest(t, http.MethodPost, route+"/:invitation_id/resend", path+"/"+invitationUUID+"/resend", "", h.Resend)
	if rec.Code != http.StatusOK {
		t.Fatalf("resend status=%d", rec.Code)
	}
	rec = performInvitationRequest(t, http.MethodDelete, route+"/:invitation_id", path+"/"+invitationUUID, "", h.Revoke)
	if rec.Code != http.StatusOK {
		t.Fatalf("revoke status=%d", rec.Code)
	}
	stub.accepted = dto.AcceptInvitationResponse{TripId: tripUUID, Role: "viewer", InvitationId: invitationUUID, AcceptedNow: true}
	const acceptPath = "/api/invitations/accept"
	rec = performInvitationRequest(t, http.MethodPost, acceptPath, acceptPath, `{"token":"secret-test-token"}`, h.Accept)
	var envelope struct {
		Data map[string]any
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &envelope); err != nil || rec.Code != http.StatusOK || len(envelope.Data) != 2 ||
		envelope.Data["trip_id"] != tripUUID || envelope.Data["role"] != "viewer" {
		t.Fatalf("accept response has wrong status or data: %d", rec.Code)
	}
	stub.accepted.AcceptedNow = false
	rec = performInvitationRequest(t, http.MethodPost, acceptPath, acceptPath, `{"token":"secret-test-token"}`, h.Accept)
	if rec.Code != http.StatusOK {
		t.Fatalf("repeated accept status=%d", rec.Code)
	}
	messages := []string{"Invitation created", "Invitation resent", "Invitation resent", "Invitation revoked", "Invitation accepted"}
	if len(audit.events) != len(messages) {
		t.Fatalf("got %d audit events, want %d", len(audit.events), len(messages))
	}
	for i, event := range audit.events {
		if event.Resource != "trip_invitation" || event.ResourceID != invitationUUID || event.ActorUserID != "user-1" || event.Message != messages[i] {
			t.Errorf("event %d: %+v", i, event)
		}
	}
}
