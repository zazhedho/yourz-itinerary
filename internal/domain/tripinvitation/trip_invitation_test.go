package domaintripinvitation

import "testing"

func TestTripInvitationTableName(t *testing.T) {
	if (TripInvitation{}).TableName() != "trip_invitations" {
		t.Fatal("unexpected table name")
	}
}
