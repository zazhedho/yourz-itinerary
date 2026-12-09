package interfacetripinvitation

import (
	"context"
	"time"

	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"
)

type RepoTripInvitationInterface interface {
	Store(ctx context.Context, invitation domaintripinvitation.TripInvitation) error
	GetByIDForUpdate(ctx context.Context, id string) (domaintripinvitation.TripInvitation, error)
	GetPendingByTripAndEmail(ctx context.Context, tripId, email string) (domaintripinvitation.TripInvitation, error)
	ListPendingByTrip(ctx context.Context, tripId string) ([]domaintripinvitation.TripInvitation, error)
	CountPendingByTrip(ctx context.Context, tripId string) (int64, error)
	CountSentByInviterSince(ctx context.Context, userId string, since time.Time) (int64, error)
	Update(ctx context.Context, invitation domaintripinvitation.TripInvitation) error
	Delete(ctx context.Context, id, hash string) error
	Revoke(ctx context.Context, tripId, id string) error
	GetByTokenHash(ctx context.Context, hash string) (domaintripinvitation.TripInvitation, error)
	HasActiveMemberByEmail(ctx context.Context, tripId, email string) (bool, error)
	WithSendLock(ctx context.Context, userId string, send func(RepoTripInvitationInterface) error) error
	RecordSend(ctx context.Context, userId string, now, since time.Time) error
	AcceptInTx(ctx context.Context, hash string, accept func(*domaintripinvitation.TripInvitation) error) (domaintripinvitation.TripInvitation, error)
}
