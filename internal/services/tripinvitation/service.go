package servicetripinvitation

import (
	"context"
	"errors"
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"

	domaintrip "yourz-itinerary/internal/domain/trip"
	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"
	domainuser "yourz-itinerary/internal/domain/user"
	"yourz-itinerary/internal/dto"
	interfacetrip "yourz-itinerary/internal/interfaces/trip"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	interfaceuser "yourz-itinerary/internal/interfaces/user"
	serviceshared "yourz-itinerary/internal/services/shared"
	"yourz-itinerary/pkg/config"
	"yourz-itinerary/utils"

	"gorm.io/gorm"
)

const (
	pendingLimit   = 20
	hourlyLimit    = 30
	resendCooldown = time.Minute
	sendWindow     = time.Hour
)

type TripInvitationService struct {
	repo     interfacetripinvitation.RepoTripInvitationInterface
	tripRepo interfacetrip.RepoTripInterface
	userRepo interfaceuser.RepoUserInterface
	sender   interfacetripinvitation.InvitationMailer
	config   config.InvitationConfig
	now      func() time.Time
}

func NewTripInvitationService(
	repo interfacetripinvitation.RepoTripInvitationInterface,
	tripRepo interfacetrip.RepoTripInterface,
	userRepo interfaceuser.RepoUserInterface,
	sender interfacetripinvitation.InvitationMailer,
	cfg config.InvitationConfig,
) *TripInvitationService {
	return &TripInvitationService{
		repo: repo, tripRepo: tripRepo, userRepo: userRepo, sender: sender, config: cfg,
		now: func() time.Time { return time.Now().UTC() },
	}
}

func (s *TripInvitationService) Create(ctx context.Context, userId, tripId string, req dto.CreateInvitationRequest) (dto.InvitationResponse, error) {
	trip, owner, err := s.inviter(ctx, userId, tripId)
	if err != nil {
		return dto.InvitationResponse{}, err
	}
	req.Email = utils.SanitizeEmail(req.Email)
	if err := validateInvitationRequest(req, owner.Email); err != nil {
		return dto.InvitationResponse{}, err
	}
	return s.send(ctx, trip, owner, func(repo interfacetripinvitation.RepoTripInvitationInterface) (domaintripinvitation.TripInvitation, error) {
		return loadOrCreateInvitation(ctx, repo, trip, req)
	})
}

func (s *TripInvitationService) List(ctx context.Context, userId, tripId string) ([]dto.InvitationResponse, error) {
	if _, err := s.ownedTrip(ctx, userId, tripId); err != nil {
		return nil, err
	}
	invitations, err := s.repo.ListPendingByTrip(ctx, tripId)
	if err != nil {
		return nil, err
	}
	list := make([]dto.InvitationResponse, 0, len(invitations))
	for _, invitation := range invitations {
		list = append(list, invitationResponse(invitation))
	}
	return list, nil
}

func (s *TripInvitationService) Resend(ctx context.Context, userId, tripId, invitationId string) (dto.InvitationResponse, error) {
	trip, owner, err := s.inviter(ctx, userId, tripId)
	if err != nil {
		return dto.InvitationResponse{}, err
	}
	return s.send(ctx, trip, owner, func(repo interfacetripinvitation.RepoTripInvitationInterface) (domaintripinvitation.TripInvitation, error) {
		invitation, err := repo.GetByIDForUpdate(ctx, invitationId)
		if err == nil && (invitation.TripId != trip.Id || invitation.Status != domaintripinvitation.StatusPending) {
			err = ErrInvitationNotFound
		}
		if err != nil {
			return invitation, invitationLookupError(err)
		}
		member, err := repo.HasActiveMemberByEmail(ctx, trip.Id, invitation.Email)
		if err == nil && member {
			err = ErrMemberExists
		}
		return invitation, err
	})
}

func (s *TripInvitationService) Revoke(ctx context.Context, userId, tripId, invitationId string) error {
	if _, err := s.ownedTrip(ctx, userId, tripId); err != nil {
		return err
	}
	return invitationLookupError(s.repo.Revoke(ctx, tripId, invitationId))
}

func (s *TripInvitationService) Preview(ctx context.Context, token string) (dto.InvitationPreview, error) {
	if !validTokenLength(token) {
		return dto.InvitationPreview{}, ErrInvitationNotFound
	}
	invitation, err := s.repo.GetByTokenHash(ctx, hashToken(token))
	if err != nil {
		return dto.InvitationPreview{}, invitationLookupError(err)
	}
	if invitation.Status != domaintripinvitation.StatusPending {
		return dto.InvitationPreview{}, ErrInvitationNotFound
	}
	trip, err := s.tripRepo.GetByID(ctx, invitation.TripId)
	if err != nil {
		return dto.InvitationPreview{}, invitationLookupError(err)
	}
	inviter, err := s.userRepo.GetByID(ctx, invitation.InvitedBy)
	if err != nil {
		return dto.InvitationPreview{}, invitationLookupError(err)
	}
	return dto.InvitationPreview{
		TripTitle: trip.Title, InviterName: inviter.Name, Role: invitation.Role,
		EmailHint: emailHint(invitation.Email), Expired: invitation.ExpiresAt.Before(s.now()),
	}, nil
}

func (s *TripInvitationService) Accept(ctx context.Context, userId, token string) (dto.AcceptInvitationResponse, error) {
	if !validTokenLength(token) {
		return dto.AcceptInvitationResponse{}, ErrInvitationNotFound
	}
	user, err := s.userRepo.GetByID(ctx, userId)
	if err != nil {
		return dto.AcceptInvitationResponse{}, invitationLookupError(err)
	}
	acceptedNow := false
	invitation, err := s.repo.AcceptInTx(ctx, hashToken(token), func(invitation *domaintripinvitation.TripInvitation) error {
		now := s.now()
		if err := checkAcceptance(*invitation, user, now); err != nil {
			return err
		}
		if invitation.Status == domaintripinvitation.StatusPending {
			invitation.Status = domaintripinvitation.StatusAccepted
			invitation.AcceptedBy = &user.Id
			invitation.AcceptedAt = &now
			acceptedNow = true
		}
		return nil
	})
	if err != nil {
		return dto.AcceptInvitationResponse{}, invitationLookupError(err)
	}
	return dto.AcceptInvitationResponse{
		TripId: invitation.TripId, Role: invitation.Role,
		InvitationId: invitation.Id, AcceptedNow: acceptedNow,
	}, nil
}

func checkAcceptance(invitation domaintripinvitation.TripInvitation, user domainuser.Users, now time.Time) error {
	if invitation.Status == domaintripinvitation.StatusAccepted && invitation.AcceptedBy != nil && *invitation.AcceptedBy == user.Id {
		return nil
	}
	if invitation.Status != domaintripinvitation.StatusPending {
		return ErrInvitationNotFound
	}
	if invitation.ExpiresAt.Before(now) {
		return ErrInvitationExpired
	}
	if user.EmailVerifiedAt == nil {
		return ErrEmailNotVerified
	}
	if utils.SanitizeEmail(user.Email) != invitation.Email {
		return ErrEmailMismatch
	}
	return nil
}

func (s *TripInvitationService) ownedTrip(ctx context.Context, userId, tripId string) (domaintrip.Trip, error) {
	trip, err := s.tripRepo.GetByID(ctx, tripId)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return domaintrip.Trip{}, serviceshared.ErrTripNotFound
	}
	if err != nil {
		return domaintrip.Trip{}, err
	}
	if trip.OwnerId != userId {
		return domaintrip.Trip{}, serviceshared.ErrAccessDenied
	}
	return trip, nil
}

func (s *TripInvitationService) inviter(ctx context.Context, userId, tripId string) (domaintrip.Trip, domainuser.Users, error) {
	trip, err := s.ownedTrip(ctx, userId, tripId)
	if err != nil {
		return trip, domainuser.Users{}, err
	}
	owner, err := s.userRepo.GetByID(ctx, userId)
	return trip, owner, err
}

func validateInvitationRequest(req dto.CreateInvitationRequest, ownerEmail string) error {
	email, err := mail.ParseAddress(req.Email)
	if err != nil || email.Address != req.Email || len(req.Email) > 255 || strings.ContainsAny(req.Email, "\r\n") {
		return ErrInvalidEmail
	}
	if req.Email == utils.SanitizeEmail(ownerEmail) {
		return ErrSelfInvite
	}
	if req.Role != serviceshared.TripRoleEditor && req.Role != serviceshared.TripRoleViewer {
		return ErrInvalidRole
	}
	return nil
}

func invitationLookupError(err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return ErrInvitationNotFound
	}
	return err
}

func invitationResponse(invitation domaintripinvitation.TripInvitation) dto.InvitationResponse {
	return dto.InvitationResponse{
		Id: invitation.Id, TripId: invitation.TripId, Email: invitation.Email, Role: invitation.Role, Status: invitation.Status,
		ExpiresAt: invitation.ExpiresAt.UTC().Format(time.RFC3339), LastSentAt: invitation.LastSentAt.UTC().Format(time.RFC3339),
		Resent: invitation.SendCount > 1,
	}
}

func emailHint(email string) string {
	_, domain, _ := strings.Cut(email, "@")
	first, _ := utf8.DecodeRuneInString(email)
	return string(first) + "***@" + domain
}
