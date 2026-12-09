package repositorytripinvitation

import (
	"context"
	"errors"
	"testing"
	"time"

	domaintripinvitation "yourz-itinerary/internal/domain/tripinvitation"

	"github.com/DATA-DOG/go-sqlmock"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func newTripInvitationMockDB(t *testing.T) (*gorm.DB, sqlmock.Sqlmock) {
	t.Helper()
	sqlDB, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("sqlmock: %v", err)
	}
	t.Cleanup(func() { _ = sqlDB.Close() })
	db, err := gorm.Open(postgres.New(postgres.Config{Conn: sqlDB, PreferSimpleProtocol: true}), &gorm.Config{})
	if err != nil {
		t.Fatalf("open gorm: %v", err)
	}
	return db, mock
}

func TestAcceptInTx(t *testing.T) {
	rejected := errors.New("rejected by service")
	for _, tc := range []struct {
		name       string
		status     string
		checkError error
		joinError  error
	}{
		{name: "joins and accepts", status: "pending"},
		{name: "already accepted", status: "accepted"},
		{name: "validation rolls back", status: "pending", checkError: rejected},
		{name: "membership failure rolls back", status: "pending", joinError: errors.New("insert failed")},
	} {
		t.Run(tc.name, func(t *testing.T) {
			db, mock := newTripInvitationMockDB(t)
			mock.ExpectBegin()
			mock.ExpectQuery(`SELECT .* FROM "trip_invitations" WHERE token_hash = .* FOR UPDATE`).
				WithArgs("hash", 1).
				WillReturnRows(sqlmock.NewRows([]string{"id", "trip_id", "role", "status", "invited_by"}).
					AddRow("invite", "trip", "editor", tc.status, "owner"))
			expectAcceptQueries(mock, tc.status, tc.checkError, tc.joinError)
			wantErr := tc.checkError
			if wantErr == nil {
				wantErr = tc.joinError
			}
			if wantErr != nil {
				mock.ExpectRollback()
			} else {
				mock.ExpectCommit()
			}
			invitation, err := NewTripInvitationRepo(db).AcceptInTx(context.Background(), "hash", func(invitation *domaintripinvitation.TripInvitation) error {
				invitation.Status = "accepted"
				invitation.AcceptedBy = new("invitee")
				invitation.AcceptedAt = new(time.Now())
				return tc.checkError
			})
			if !errors.Is(err, wantErr) || wantErr == nil && invitation.Status != "accepted" {
				t.Fatalf("AcceptInTx() = %+v, %v", invitation, err)
			}
			if err := mock.ExpectationsWereMet(); err != nil {
				t.Fatalf("unmet sql expectations: %v", err)
			}
		})
	}
}

func expectAcceptQueries(mock sqlmock.Sqlmock, status string, checkError, joinError error) {
	if checkError == nil && status == "accepted" {
		mock.ExpectQuery(`SELECT "id" FROM "trips".*deleted_at`).WithArgs("trip", 1).WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("trip"))
		mock.ExpectQuery(`SELECT .* FROM "trip_members".*deleted_at`).WithArgs("trip", "invitee", 1).WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("member"))
	}
	if checkError == nil && status == "pending" {
		mock.ExpectQuery(`SELECT "id" FROM "trips".*deleted_at.* FOR SHARE`).
			WithArgs("trip", 1).WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow("trip"))
		insert := mock.ExpectExec(`INSERT INTO "trip_members".* ON CONFLICT \("trip_id","user_id"\) WHERE deleted_at IS NULL DO NOTHING`)
		if joinError == nil {
			insert.WillReturnResult(sqlmock.NewResult(0, 0))
			mock.ExpectExec(`UPDATE "trip_invitations" SET .* WHERE "id" =`).
				WillReturnResult(sqlmock.NewResult(0, 1))
		} else {
			insert.WillReturnError(joinError)
		}
	}
}
