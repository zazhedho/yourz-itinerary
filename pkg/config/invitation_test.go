package config

import "testing"

func TestLoadInvitationConfigLimits(t *testing.T) {
	for _, tc := range []struct {
		name, pending, hourly string
		wantPending, wantHour int
	}{
		{"defaults", "", "", 10, 10},
		{"from env", "25", "40", 25, 40},
		{"zero falls back", "0", "0", 10, 10},
		{"negative falls back", "-3", "-1", 10, 10},
		{"not a number falls back", "many", "lots", 10, 10},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("INVITATION_MAX_PENDING", tc.pending)
			t.Setenv("INVITATION_MAX_SENDS_PER_HOUR", tc.hourly)
			got := LoadInvitationConfig()
			if got.PendingLimit != tc.wantPending || got.HourlyLimit != tc.wantHour {
				t.Fatalf("limits = %d/%d, want %d/%d", got.PendingLimit, got.HourlyLimit, tc.wantPending, tc.wantHour)
			}
		})
	}
}
