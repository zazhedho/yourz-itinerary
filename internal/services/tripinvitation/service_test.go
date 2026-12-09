package servicetripinvitation

import (
	"context"
	"encoding/base64"
	"errors"
	"net/url"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	domaintrip "yourz-itinerary/internal/domain/trip"
	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"
	domainuser "yourz-itinerary/internal/domain/user"
	"yourz-itinerary/internal/dto"
	interfacetrip "yourz-itinerary/internal/interfaces/trip"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	interfaceuser "yourz-itinerary/internal/interfaces/user"
	serviceshared "yourz-itinerary/internal/services/shared"
	"yourz-itinerary/pkg/config"

	"gorm.io/gorm"
)

const (
	testTrip    = "trip-1"
	testOwner   = "owner-1"
	testInvitee = "invitee-1"
	testEmail   = "person@example.com"
	testTitle   = "<script>"
	testName    = "A\r\nBcc: x@y.z"
)

type tripRepoStub struct {
	interfacetrip.RepoTripInterface
	trip domaintrip.Trip
	err  error
}

func (s *tripRepoStub) GetByID(context.Context, string) (domaintrip.Trip, error) {
	return s.trip, s.err
}

type userRepoStub struct {
	interfaceuser.RepoUserInterface
	users map[string]domainuser.Users
}

func (s *userRepoStub) GetByID(_ context.Context, id string) (domainuser.Users, error) {
	if user, ok := s.users[id]; ok {
		return user, nil
	}
	return domainuser.Users{}, gorm.ErrRecordNotFound
}

type invitationRepoStub struct {
	rows    map[string]domaintripinvitation.TripInvitation
	members int
	active  bool
	pending int64
	sends   []time.Time
	mu      sync.Mutex
}

func (s *invitationRepoStub) Store(_ context.Context, invitation domaintripinvitation.TripInvitation) error {
	s.rows[invitation.Id] = invitation
	return nil
}

func (s *invitationRepoStub) GetByIDForUpdate(_ context.Context, id string) (domaintripinvitation.TripInvitation, error) {
	if invitation, ok := s.rows[id]; ok {
		return invitation, nil
	}
	return domaintripinvitation.TripInvitation{}, gorm.ErrRecordNotFound
}

func (s *invitationRepoStub) GetPendingByTripAndEmail(_ context.Context, tripId, email string) (domaintripinvitation.TripInvitation, error) {
	for _, invitation := range s.rows {
		if invitation.TripId == tripId && invitation.Email == email && invitation.Status == "pending" {
			return invitation, nil
		}
	}
	return domaintripinvitation.TripInvitation{}, gorm.ErrRecordNotFound
}

func (s *invitationRepoStub) ListPendingByTrip(_ context.Context, tripId string) ([]domaintripinvitation.TripInvitation, error) {
	var list []domaintripinvitation.TripInvitation
	for _, invitation := range s.rows {
		if invitation.TripId == tripId && invitation.Status == "pending" {
			list = append(list, invitation)
		}
	}
	slices.SortFunc(list, func(a, b domaintripinvitation.TripInvitation) int { return b.CreatedAt.Compare(a.CreatedAt) })
	return list, nil
}

func (s *invitationRepoStub) CountPendingByTrip(context.Context, string) (int64, error) {
	return s.pending, nil
}

func (s *invitationRepoStub) CountSentByInviterSince(_ context.Context, _ string, since time.Time) (int64, error) {
	var count int64
	for _, send := range s.sends {
		if send.After(since) {
			count++
		}
	}
	return count, nil
}

func (s *invitationRepoStub) Update(ctx context.Context, invitation domaintripinvitation.TripInvitation) error {
	return s.Store(ctx, invitation)
}

func (s *invitationRepoStub) Delete(_ context.Context, id, hash string) error {
	invitation := s.rows[id]
	if invitation.TokenHash == hash && invitation.Status == "pending" {
		delete(s.rows, id)
	}
	return nil
}

func (s *invitationRepoStub) Revoke(_ context.Context, tripId, id string) error {
	invitation := s.rows[id]
	if invitation.TripId != tripId || invitation.Status != "pending" {
		return gorm.ErrRecordNotFound
	}
	invitation.Status = "revoked"
	s.rows[id] = invitation
	return nil
}

func (s *invitationRepoStub) GetByTokenHash(_ context.Context, hash string) (domaintripinvitation.TripInvitation, error) {
	for _, invitation := range s.rows {
		if invitation.TokenHash == hash {
			return invitation, nil
		}
	}
	return domaintripinvitation.TripInvitation{}, gorm.ErrRecordNotFound
}

func (s *invitationRepoStub) HasActiveMemberByEmail(context.Context, string, string) (bool, error) {
	return s.active, nil
}

func (s *invitationRepoStub) WithSendLock(_ context.Context, _ string, send func(interfacetripinvitation.RepoTripInvitationInterface) error) error {
	return send(s)
}

func (s *invitationRepoStub) RecordSend(_ context.Context, _ string, now, _ time.Time) error {
	s.sends = append(s.sends, now)
	return nil
}

func (s *invitationRepoStub) AcceptInTx(ctx context.Context, hash string, accept func(*domaintripinvitation.TripInvitation) error) (domaintripinvitation.TripInvitation, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	invitation, err := s.GetByTokenHash(ctx, hash)
	if err != nil {
		return invitation, err
	}
	previous := invitation.Status
	if err := accept(&invitation); err != nil {
		return invitation, err
	}
	if previous != "pending" && !s.active {
		return invitation, gorm.ErrRecordNotFound
	}
	if previous == "pending" && !s.active {
		s.members++
		s.active = true
	}
	s.rows[invitation.Id] = invitation
	return invitation, nil
}

type invitationMailerStub struct {
	to, inviter, title, role, inviteURL string
	ttl                                 time.Duration
	err                                 error
}

func (m *invitationMailerStub) SendTripInvitation(to, _, inviter, title, role, acceptURL string, ttl time.Duration) error {
	m.to, m.inviter, m.title, m.role, m.inviteURL, m.ttl = to, inviter, title, role, acceptURL, ttl
	return m.err
}

func (m *invitationMailerStub) token(t *testing.T) string {
	t.Helper()
	parsed, err := url.Parse(m.inviteURL)
	if err != nil {
		t.Fatal("mailer received an invalid URL")
	}
	token := parsed.Query().Get("token")
	data, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil || len(data) != 32 {
		t.Fatal("mailer link does not contain a 32-byte URL-safe token")
	}
	return token
}

func invitationServiceForTest() (*TripInvitationService, *invitationRepoStub, *invitationMailerStub, *time.Time) {
	repo := &invitationRepoStub{rows: make(map[string]domaintripinvitation.TripInvitation)}
	verified := time.Now()
	sender := &invitationMailerStub{}
	trip := &tripRepoStub{trip: domaintrip.Trip{Id: testTrip, OwnerId: testOwner, Title: testTitle}}
	users := &userRepoStub{users: map[string]domainuser.Users{
		testOwner:   {Id: testOwner, Email: "owner@example.com", Name: testName},
		testInvitee: {Id: testInvitee, Email: strings.ToUpper(testEmail), EmailVerifiedAt: &verified},
		"other":     {Id: "other", Email: "other@example.com", EmailVerifiedAt: &verified},
	}}
	svc := NewTripInvitationService(repo, trip, users, sender, config.InvitationConfig{PendingLimit: 10, HourlyLimit: 10,
		URLTemplate: "https://example.com/invitations/accept?token={token}",
		TTL:         24 * time.Hour,
	})
	now := time.Now().UTC()
	svc.now = func() time.Time { return now }
	return svc, repo, sender, &now
}

func createTestInvitation(t *testing.T, svc *TripInvitationService, email, role string) dto.InvitationResponse {
	t.Helper()
	invitation, err := svc.Create(context.Background(), testOwner, testTrip, dto.CreateInvitationRequest{Email: email, Role: role})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	return invitation
}

func TestInvitationCreateRules(t *testing.T) {
	for _, tc := range []struct {
		name   string
		change func(*TripInvitationService, *invitationRepoStub, dto.CreateInvitationRequest) dto.CreateInvitationRequest
		want   error
	}{
		{"missing trip", func(s *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			s.tripRepo.(*tripRepoStub).err = gorm.ErrRecordNotFound
			return req
		}, serviceshared.ErrTripNotFound},
		{"non-owner", func(s *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			s.tripRepo.(*tripRepoStub).trip.OwnerId = "other"
			return req
		}, serviceshared.ErrAccessDenied},
		{"self invite", func(_ *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			req.Email = " OWNER@Example.com "
			return req
		}, ErrSelfInvite},
		{"invalid email", func(_ *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			req.Email = "Victim <person@example.com>"
			return req
		}, ErrInvalidEmail},
		{"invalid role", func(_ *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			req.Role = "owner"
			return req
		}, ErrInvalidRole},
		{"active member", func(_ *TripInvitationService, r *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			r.active = true
			return req
		}, ErrMemberExists},
		{"trip limit", func(_ *TripInvitationService, r *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			r.pending = 10
			return req
		}, ErrPendingLimit},
		{"missing URL", func(s *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			s.config.URLTemplate = " "
			return req
		}, ErrInvitationNotConfigured},
		{"missing SMTP", func(s *TripInvitationService, _ *invitationRepoStub, req dto.CreateInvitationRequest) dto.CreateInvitationRequest {
			s.sender = nil
			return req
		}, ErrInvitationNotConfigured},
	} {
		t.Run(tc.name, func(t *testing.T) {
			svc, repo, sender, _ := invitationServiceForTest()
			req := tc.change(svc, repo, dto.CreateInvitationRequest{Email: testEmail, Role: "viewer"})
			_, err := svc.Create(context.Background(), testOwner, testTrip, req)
			if !errors.Is(err, tc.want) || len(repo.rows) != 0 || sender.to != "" {
				t.Fatalf("error = %v, want %v; rows=%d, sent=%t", err, tc.want, len(repo.rows), sender.to != "")
			}
		})
	}
}

func TestInvitationRotatesAndNormalizesEmail(t *testing.T) {
	ctx := context.Background()
	svc, repo, sender, now := invitationServiceForTest()
	first := createTestInvitation(t, svc, "  Person@EXAMPLE.COM ", "viewer")
	oldToken := sender.token(t)
	if first.Email != testEmail || first.Status != "pending" || sender.to != testEmail || sender.inviter != testName ||
		sender.title != testTitle || sender.role != "viewer" || sender.ttl != 24*time.Hour || repo.members != 0 {
		t.Fatal("invitation did not normalize, pass mail details, or stay pending")
	}
	if first.ExpiresAt != now.Add(24*time.Hour).Format(time.RFC3339) || repo.rows[first.Id].TokenHash != hashToken(oldToken) {
		t.Fatal("wrong expiry or token hash")
	}
	if _, err := svc.Resend(ctx, testOwner, testTrip, first.Id); !errors.Is(err, ErrResendCooldown) {
		t.Fatalf("immediate resend = %v", err)
	}
	*now = now.Add(time.Minute)
	repo.pending = 10
	second := createTestInvitation(t, svc, testEmail, "editor")
	if first.Id != second.Id || second.Role != "editor" || len(repo.rows) != 1 || !second.Resent {
		t.Fatalf("re-invite did not reuse and update the row: %+v", second)
	}
	newToken := sender.token(t)
	assertUnknownInvitation(t, svc, oldToken)
	*now = now.Add(time.Minute)
	if _, err := svc.Resend(ctx, testOwner, strings.ToUpper(testTrip), first.Id); err != nil {
		t.Fatalf("Resend() = %v", err)
	}
	assertUnknownInvitation(t, svc, newToken)
	preview, err := svc.Preview(ctx, sender.token(t))
	if err != nil || preview.TripTitle != testTitle || preview.InviterName != testName || preview.EmailHint != "p***@example.com" || preview.Role != "editor" || preview.Expired {
		t.Fatalf("Preview() = %+v, %v", preview, err)
	}
}

func assertUnknownInvitation(t *testing.T, svc *TripInvitationService, token string) {
	t.Helper()
	if _, err := svc.Preview(context.Background(), token); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("Preview() = %v, want not found", err)
	}
	if _, err := svc.Accept(context.Background(), testInvitee, token); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("Accept() = %v, want not found", err)
	}
}

func TestInvitationHourlyLimitAndDeliveryFailure(t *testing.T) {
	ctx := context.Background()
	svc, repo, sender, now := invitationServiceForTest()
	for range 10 {
		repo.sends = append(repo.sends, now.Add(-59*time.Minute))
	}
	req := dto.CreateInvitationRequest{Email: testEmail, Role: "viewer"}
	if _, err := svc.Create(ctx, testOwner, testTrip, req); !errors.Is(err, ErrSendLimit) {
		t.Fatalf("hourly limit = %v", err)
	}
	*now = now.Add(time.Minute)
	sender.err = errors.New("mail failure")
	if _, err := svc.Create(ctx, testOwner, testTrip, req); !errors.Is(err, ErrInvitationDeliveryFailed) || len(repo.rows) != 0 {
		t.Fatalf("failed send: rows=%d error=%v", len(repo.rows), err)
	}
	sender.err = nil
	first := createTestInvitation(t, svc, testEmail, "viewer")
	oldToken := sender.token(t)
	*now = now.Add(time.Minute)
	sender.err = errors.New("mail failure")
	if _, err := svc.Resend(ctx, testOwner, testTrip, first.Id); !errors.Is(err, ErrInvitationDeliveryFailed) {
		t.Fatalf("failed resend = %v", err)
	}
	assertUnknownInvitation(t, svc, oldToken)
	if repo.rows[first.Id].Status != "pending" || repo.rows[first.Id].SendCount != 2 {
		t.Fatalf("failed resend did not keep the rotated pending invitation")
	}
	*now = now.Add(time.Minute)
	sender.err = nil
	if _, err := svc.Resend(ctx, testOwner, testTrip, first.Id); err != nil {
		t.Fatalf("retry after cooldown = %v", err)
	}
}

func TestInvitationAcceptEmailAndConcurrency(t *testing.T) {
	ctx := context.Background()
	svc, repo, sender, _ := invitationServiceForTest()
	first := createTestInvitation(t, svc, testEmail, "editor")
	token := sender.token(t)
	if _, err := svc.Accept(ctx, "other", token); !errors.Is(err, ErrEmailMismatch) || repo.rows[first.Id].Status != "pending" || repo.members != 0 {
		t.Fatalf("mismatched acceptance changed membership or returned unexpected error: %v", err)
	}

	results := make(chan dto.AcceptInvitationResponse, 2)
	for range 2 {
		go func() {
			result, err := svc.Accept(ctx, testInvitee, token)
			if err != nil {
				t.Error(err)
			}
			results <- result
		}()
	}
	a, b := <-results, <-results
	if a.TripId != testTrip || b.TripId != testTrip || a.Role != "editor" || b.Role != "editor" || a.AcceptedNow == b.AcceptedNow || repo.members != 1 {
		t.Fatalf("accept results = %+v, %+v; memberships=%d", a, b, repo.members)
	}
	if _, err := svc.Preview(ctx, token); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("accepted preview = %v", err)
	}
	if _, err := svc.Accept(ctx, "other", token); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("accepted by someone else = %v", err)
	}
}

func TestInvitationListExpiryAndRevoke(t *testing.T) {
	ctx := context.Background()
	svc, _, sender, now := invitationServiceForTest()
	first := createTestInvitation(t, svc, testEmail, "viewer")
	token := sender.token(t)
	*now = now.Add(24*time.Hour + time.Second)
	preview, err := svc.Preview(ctx, token)
	if err != nil || !preview.Expired {
		t.Fatalf("expired preview = %+v, %v", preview, err)
	}
	if _, err := svc.Accept(ctx, testInvitee, token); !errors.Is(err, ErrInvitationExpired) {
		t.Fatalf("expired accept = %v", err)
	}
	second := createTestInvitation(t, svc, "second@example.com", "editor")
	list, err := svc.List(ctx, testOwner, testTrip)
	if err != nil || len(list) != 2 || list[0].Id != second.Id || list[1].Id != first.Id {
		t.Fatalf("List() = %+v, %v", list, err)
	}
	if _, err := svc.List(ctx, "other", testTrip); !errors.Is(err, serviceshared.ErrAccessDenied) {
		t.Fatalf("non-owner list = %v", err)
	}
	if err := svc.Revoke(ctx, "other", testTrip, first.Id); !errors.Is(err, serviceshared.ErrAccessDenied) {
		t.Fatalf("non-owner revoke = %v", err)
	}
	if err := svc.Revoke(ctx, testOwner, testTrip, first.Id); err != nil {
		t.Fatal(err)
	}
	assertUnknownInvitation(t, svc, token)
	if _, err := svc.Resend(ctx, testOwner, testTrip, first.Id); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("revoked resend = %v", err)
	}
}

func TestInvitationURLWithoutPlaceholder(t *testing.T) {
	svc, _, sender, _ := invitationServiceForTest()
	svc.config.URLTemplate = "https://example.com/invitations/accept?source=email"
	createTestInvitation(t, svc, testEmail, "viewer")
	sender.token(t)
	if !strings.Contains(sender.inviteURL, "?source=email&token=") {
		t.Fatal("token was not appended to the existing query")
	}
}

func TestInvitationAcceptUsesAccountEmailNormalization(t *testing.T) {
	svc, repo, sender, _ := invitationServiceForTest()
	user := svc.userRepo.(*userRepoStub).users[testInvitee]
	user.Email = "ς@example.com"
	svc.userRepo.(*userRepoStub).users[testInvitee] = user
	invitation := createTestInvitation(t, svc, "σ@example.com", "viewer")
	_, err := svc.Accept(t.Context(), testInvitee, sender.token(t))
	if !errors.Is(err, ErrEmailMismatch) || repo.rows[invitation.Id].Status != "pending" || repo.members != 0 {
		t.Fatalf("distinct account email accepted or changed the invitation: %v", err)
	}
}

func TestAcceptRequiresVerifiedEmail(t *testing.T) {
	svc, repo, sender, _ := invitationServiceForTest()
	invite := createTestInvitation(t, svc, testEmail, "viewer")
	user := svc.userRepo.(*userRepoStub).users[testInvitee]
	user.EmailVerifiedAt = nil
	svc.userRepo.(*userRepoStub).users[testInvitee] = user
	_, err := svc.Accept(t.Context(), testInvitee, sender.token(t))
	if err == nil || repo.rows[invite.Id].Status != "pending" || repo.members != 0 {
		t.Fatalf("unverified acceptance: %v", err)
	}
	verified := time.Now()
	user = svc.userRepo.(*userRepoStub).users[testInvitee]
	user.EmailVerifiedAt = &verified
	svc.userRepo.(*userRepoStub).users[testInvitee] = user
	if _, err := svc.Accept(t.Context(), testInvitee, sender.token(t)); err != nil {
		t.Fatalf("verified acceptance: %v", err)
	}
}

func TestResendRejectsActiveMember(t *testing.T) {
	svc, repo, _, now := invitationServiceForTest()
	invite := createTestInvitation(t, svc, testEmail, "viewer")
	*now = now.Add(time.Minute)
	repo.active = true
	if _, err := svc.Resend(t.Context(), testOwner, testTrip, invite.Id); !errors.Is(err, ErrMemberExists) {
		t.Fatalf("resend: %v", err)
	}
}

func TestAcceptAfterRemoval(t *testing.T) {
	svc, repo, sender, _ := invitationServiceForTest()
	createTestInvitation(t, svc, testEmail, "viewer")
	token := sender.token(t)
	if _, err := svc.Accept(t.Context(), testInvitee, token); err != nil {
		t.Fatal(err)
	}
	repo.active = false
	if _, err := svc.Accept(t.Context(), testInvitee, token); !errors.Is(err, ErrInvitationNotFound) {
		t.Fatalf("accept after removal: %v", err)
	}
}

func TestPendingLimitBoundary(t *testing.T) {
	for _, tc := range []struct {
		count int64
		want  error
	}{{9, nil}, {10, ErrPendingLimit}} {
		svc, repo, _, _ := invitationServiceForTest()
		repo.pending = tc.count
		_, err := svc.Create(t.Context(), testOwner, testTrip, dto.CreateInvitationRequest{Email: testEmail, Role: "viewer"})
		if !errors.Is(err, tc.want) {
			t.Errorf("count %d: %v", tc.count, err)
		}
	}
}

func TestResendOtherTripAndRevokeFinalStatuses(t *testing.T) {
	svc, repo, _, _ := invitationServiceForTest()
	invite := createTestInvitation(t, svc, testEmail, "viewer")
	row := repo.rows[invite.Id]
	row.TripId = "another-trip"
	repo.rows[invite.Id] = row
	if _, err := svc.Resend(t.Context(), testOwner, testTrip, invite.Id); !errors.Is(err, ErrInvitationNotFound) {
		t.Errorf("resend other trip: %v", err)
	}
	for _, status := range []string{"revoked", "accepted"} {
		row.TripId, row.Status = testTrip, status
		repo.rows[invite.Id] = row
		if err := svc.Revoke(t.Context(), testOwner, testTrip, invite.Id); !errors.Is(err, ErrInvitationNotFound) {
			t.Errorf("revoke %s: %v", status, err)
		}
	}
}
