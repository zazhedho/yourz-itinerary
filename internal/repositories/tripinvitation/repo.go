package repositorytripinvitation

import (
	"context"
	"time"

	domaintrip "yourz-itinerary/internal/domain/trip"
	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"
	domaintripmember "yourz-itinerary/internal/domain/tripmember"
	domainuser "yourz-itinerary/internal/domain/user"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	repositorygeneric "yourz-itinerary/internal/repositories/generic"
	"yourz-itinerary/utils"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"gorm.io/gorm/logger"
)

const (
	idCondition          = "id = ?"
	hashCondition        = "token_hash = ?"
	sendTable            = "trip_invitation_sends"
	sendInviterCondition = "inviter_id = ?"
)

type repo struct {
	*repositorygeneric.GenericRepository[domaintripinvitation.TripInvitation]
}

func NewTripInvitationRepo(db *gorm.DB) interfacetripinvitation.RepoTripInvitationInterface {
	if db != nil {
		db = db.Session(&gorm.Session{Logger: db.Logger.LogMode(logger.Silent)})
	}
	return &repo{GenericRepository: repositorygeneric.New[domaintripinvitation.TripInvitation](db)}
}

func (r *repo) GetByIDForUpdate(ctx context.Context, id string) (domaintripinvitation.TripInvitation, error) {
	var invitation domaintripinvitation.TripInvitation
	err := r.DB.WithContext(ctx).Clauses(clause.Locking{Strength: "UPDATE"}).Where(idCondition, id).First(&invitation).Error
	return invitation, err
}

func (r *repo) pendingByTrip(ctx context.Context, tripId string) *gorm.DB {
	return r.DB.WithContext(ctx).Model(&domaintripinvitation.TripInvitation{}).
		Where("trip_id = ? AND status = ?", tripId, domaintripinvitation.StatusPending)
}

func (r *repo) GetPendingByTripAndEmail(ctx context.Context, tripId, email string) (domaintripinvitation.TripInvitation, error) {
	var invitation domaintripinvitation.TripInvitation
	err := r.pendingByTrip(ctx, tripId).Clauses(clause.Locking{Strength: "UPDATE"}).Where("email = ?", email).First(&invitation).Error
	return invitation, err
}

func (r *repo) ListPendingByTrip(ctx context.Context, tripId string) ([]domaintripinvitation.TripInvitation, error) {
	var invitations []domaintripinvitation.TripInvitation
	err := r.pendingByTrip(ctx, tripId).Order("created_at DESC, id DESC").Find(&invitations).Error
	return invitations, err
}

func (r *repo) CountPendingByTrip(ctx context.Context, tripId string) (int64, error) {
	var count int64
	err := r.pendingByTrip(ctx, tripId).Count(&count).Error
	return count, err
}

func (r *repo) CountSentByInviterSince(ctx context.Context, userId string, since time.Time) (int64, error) {
	var count int64
	err := r.DB.WithContext(ctx).Table(sendTable).
		Where(sendInviterCondition+" AND sent_at > ?", userId, since).Count(&count).Error
	return count, err
}

func (r *repo) Update(ctx context.Context, invitation domaintripinvitation.TripInvitation) error {
	return r.DB.WithContext(ctx).Model(&invitation).
		Select("role", "token_hash", "expires_at", "last_sent_at", "send_count", "updated_at").
		Updates(&invitation).Error
}

func (r *repo) Delete(ctx context.Context, id, hash string) error {
	return r.DB.WithContext(ctx).Where(idCondition+" AND "+hashCondition+" AND status = ?", id, hash, domaintripinvitation.StatusPending).
		Delete(&domaintripinvitation.TripInvitation{}).Error
}

func (r *repo) Revoke(ctx context.Context, tripId, id string) error {
	result := r.pendingByTrip(ctx, tripId).Where(idCondition, id).Update("status", domaintripinvitation.StatusRevoked)
	if result.Error == nil && result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return result.Error
}

func (r *repo) GetByTokenHash(ctx context.Context, hash string) (domaintripinvitation.TripInvitation, error) {
	return r.GetOneByField(ctx, "token_hash", hash)
}

func (r *repo) HasActiveMemberByEmail(ctx context.Context, tripId, email string) (bool, error) {
	var count int64
	err := r.DB.WithContext(ctx).Model(&domaintripmember.TripMember{}).
		Joins("JOIN users ON users.id = trip_members.user_id AND users.deleted_at IS NULL").
		Where("trip_members.trip_id = ? AND users.email = ?", tripId, email).Count(&count).Error
	return count > 0, err
}

func (r *repo) WithSendLock(ctx context.Context, userId string, send func(interfacetripinvitation.RepoTripInvitationInterface) error) error {
	return r.DB.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// The inviter owns the trip, so this lock serializes both quotas across servers.
		if err := tx.Select("id").Clauses(clause.Locking{Strength: "NO KEY UPDATE"}).
			Where(idCondition, userId).First(&domainuser.Users{}).Error; err != nil {
			return err
		}
		return send(&repo{GenericRepository: repositorygeneric.New[domaintripinvitation.TripInvitation](tx)})
	})
}

func (r *repo) RecordSend(ctx context.Context, userId string, now, since time.Time) error {
	if err := r.DB.WithContext(ctx).Exec("DELETE FROM "+sendTable+" WHERE "+sendInviterCondition+" AND sent_at <= ?", userId, since).Error; err != nil {
		return err
	}
	return r.DB.WithContext(ctx).Exec("INSERT INTO "+sendTable+" (inviter_id, sent_at) VALUES (?, ?)", userId, now).Error
}

func (r *repo) AcceptInTx(ctx context.Context, hash string, accept func(*domaintripinvitation.TripInvitation) error) (domaintripinvitation.TripInvitation, error) {
	var invitation domaintripinvitation.TripInvitation
	err := r.DB.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where(hashCondition, hash).First(&invitation).Error
		if err != nil {
			return err
		}
		pending := invitation.Status == domaintripinvitation.StatusPending
		if err := accept(&invitation); err != nil {
			return err
		}
		if !pending {
			return checkExistingMembership(tx, invitation)
		}
		return acceptInvitation(tx, invitation)
	})
	return invitation, err
}

func acceptInvitation(tx *gorm.DB, invitation domaintripinvitation.TripInvitation) error {
	if err := tx.Select("id").Clauses(clause.Locking{Strength: "SHARE"}).
		Where(idCondition, invitation.TripId).First(&domaintrip.Trip{}).Error; err != nil {
		return err
	}
	member := domaintripmember.TripMember{
		Id: utils.CreateUUID(), TripId: invitation.TripId, UserId: *invitation.AcceptedBy,
		Role: invitation.Role, CreatedBy: invitation.InvitedBy, UpdatedBy: *invitation.AcceptedBy,
		CreatedAt: *invitation.AcceptedAt,
	}
	if err := tx.Clauses(clause.OnConflict{
		Columns:     []clause.Column{{Name: "trip_id"}, {Name: "user_id"}},
		TargetWhere: clause.Where{Exprs: []clause.Expression{clause.Expr{SQL: "deleted_at IS NULL"}}},
		DoNothing:   true,
	}).Create(&member).Error; err != nil {
		return err
	}
	return tx.Model(&invitation).Select("status", "accepted_by", "accepted_at", "updated_at").Updates(&invitation).Error
}

func checkExistingMembership(tx *gorm.DB, invitation domaintripinvitation.TripInvitation) error {
	if err := tx.Select("id").Where(idCondition, invitation.TripId).First(&domaintrip.Trip{}).Error; err != nil {
		return err
	}
	var member domaintripmember.TripMember
	return tx.Where("trip_id = ? AND user_id = ?", invitation.TripId, *invitation.AcceptedBy).First(&member).Error
}
