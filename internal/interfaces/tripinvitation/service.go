package interfacetripinvitation

import (
	"context"
	"time"

	"yourz-itinerary/internal/dto"
)

type ServiceTripInvitationInterface interface {
	Create(ctx context.Context, userId, tripId string, req dto.CreateInvitationRequest) (dto.InvitationResponse, error)
	List(ctx context.Context, userId, tripId string) ([]dto.InvitationResponse, error)
	Resend(ctx context.Context, userId, tripId, invitationId string) (dto.InvitationResponse, error)
	Revoke(ctx context.Context, userId, tripId, invitationId string) error
	Preview(ctx context.Context, token string) (dto.InvitationPreview, error)
	Accept(ctx context.Context, userId, token string) (dto.AcceptInvitationResponse, error)
}

type InvitationMailer interface {
	SendTripInvitation(to, appName, inviterName, tripTitle, role, acceptURL string, ttl time.Duration) error
}
