package servicetripinvitation

import (
	"context"
	"errors"
	"strings"
	"time"

	domaintrip "yourz-itinerary/internal/domain/trip"
	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"
	domainuser "yourz-itinerary/internal/domain/user"
	"yourz-itinerary/internal/dto"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	"yourz-itinerary/pkg/logger"
	"yourz-itinerary/utils"

	"gorm.io/gorm"
)

func loadOrCreateInvitation(ctx context.Context, repo interfacetripinvitation.RepoTripInvitationInterface, trip domaintrip.Trip, req dto.CreateInvitationRequest, pendingLimit int) (domaintripinvitation.TripInvitation, error) {
	invitation, err := repo.GetPendingByTripAndEmail(ctx, trip.Id, req.Email)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return invitation, err
	}
	memberExists, err := repo.HasActiveMemberByEmail(ctx, trip.Id, req.Email)
	if err != nil {
		return invitation, err
	}
	if memberExists {
		return invitation, ErrMemberExists
	}
	if invitation.Id != "" {
		invitation.Role = req.Role
		return invitation, nil
	}

	count, err := repo.CountPendingByTrip(ctx, trip.Id)
	if err != nil {
		return invitation, err
	}
	if count >= int64(pendingLimit) {
		return invitation, ErrPendingLimit
	}
	return domaintripinvitation.TripInvitation{
		TripId: trip.Id, Email: req.Email, Role: req.Role, InvitedBy: trip.OwnerId, Status: domaintripinvitation.StatusPending,
	}, nil
}

func (s *TripInvitationService) send(ctx context.Context, trip domaintrip.Trip, owner domainuser.Users, load func(interfacetripinvitation.RepoTripInvitationInterface) (domaintripinvitation.TripInvitation, error)) (dto.InvitationResponse, error) {
	if s.sender == nil || strings.TrimSpace(s.config.URLTemplate) == "" {
		return dto.InvitationResponse{}, ErrInvitationNotConfigured
	}
	token, err := newToken()
	if err != nil {
		return dto.InvitationResponse{}, err
	}
	var invitation domaintripinvitation.TripInvitation
	err = s.repo.WithSendLock(ctx, owner.Id, func(repo interfacetripinvitation.RepoTripInvitationInterface) error {
		var err error
		invitation, err = load(repo)
		if err != nil {
			return err
		}
		return s.persistSend(ctx, repo, &invitation, hashToken(token))
	})
	if err != nil {
		return dto.InvitationResponse{}, err
	}
	if err := s.deliver(ctx, trip.Title, owner.Name, invitation, token); err != nil {
		return dto.InvitationResponse{}, err
	}
	return invitationResponse(invitation), nil
}

func (s *TripInvitationService) persistSend(ctx context.Context, repo interfacetripinvitation.RepoTripInvitationInterface, invitation *domaintripinvitation.TripInvitation, hash string) error {
	now := s.now()
	if now.Before(invitation.LastSentAt.Add(resendCooldown)) {
		return ErrResendCooldown
	}
	since := now.Add(-sendWindow)
	count, err := repo.CountSentByInviterSince(ctx, invitation.InvitedBy, since)
	if err != nil {
		return err
	}
	if count >= int64(s.config.HourlyLimit) {
		return ErrSendLimit
	}

	invitation.TokenHash = hash
	invitation.ExpiresAt = now.Add(s.config.TTL)
	invitation.LastSentAt = now
	invitation.SendCount++
	if err := storeInvitation(ctx, repo, invitation, now); err != nil {
		return err
	}
	return repo.RecordSend(ctx, invitation.InvitedBy, now, since)
}

func storeInvitation(ctx context.Context, repo interfacetripinvitation.RepoTripInvitationInterface, invitation *domaintripinvitation.TripInvitation, now time.Time) error {
	if invitation.Id == "" {
		invitation.Id = utils.CreateUUID()
		invitation.CreatedAt = now
		return repo.Store(ctx, *invitation)
	}
	invitation.UpdatedAt = &now
	return repo.Update(ctx, *invitation)
}

func (s *TripInvitationService) deliver(ctx context.Context, title, inviterName string, invitation domaintripinvitation.TripInvitation, token string) error {
	acceptURL := s.config.AcceptURL(token)
	err := s.sender.SendTripInvitation(invitation.Email, s.config.AppName, inviterName, title, invitation.Role, acceptURL, s.config.TTL)
	if err == nil {
		return nil
	}
	logger.WriteLog(logger.LogLevelError, "Invitation delivery error: ", strings.ReplaceAll(err.Error(), token, "[redacted]"))
	if invitation.SendCount == 1 {
		cleanupCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()
		if err := s.repo.Delete(cleanupCtx, invitation.Id, invitation.TokenHash); err != nil {
			logger.WriteLog(logger.LogLevelError, "[TripInvitationService][Deliver] Failed to delete undelivered invitation")
		}
	}
	return ErrInvitationDeliveryFailed
}
