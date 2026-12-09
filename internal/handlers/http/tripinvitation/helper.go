package handlertripinvitation

import (
	"errors"
	"fmt"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"net/http"
	"strings"
	domainaudit "yourz-itinerary/internal/domain/audit"
	handlercommon "yourz-itinerary/internal/handlers/http/common"
	serviceshared "yourz-itinerary/internal/services/shared"
	servicetripinvitation "yourz-itinerary/internal/services/tripinvitation"
	"yourz-itinerary/pkg/logger"
	"yourz-itinerary/pkg/response"
	"yourz-itinerary/utils"
)

const messageInvitationResent = "Invitation resent"

func invitationPath(ctx *gin.Context, logId uuid.UUID) (string, string, bool) {
	tripId, err := utils.ValidateUUID(ctx, logId)
	if err != nil {
		return "", "", false
	}
	invitationId := ctx.Param("invitation_id")
	if _, err := uuid.Parse(invitationId); err != nil {
		ctx.JSON(http.StatusBadRequest, response.Response(http.StatusBadRequest, "invitation_id must be a valid UUID", logId, nil))
		return "", "", false
	}
	return tripId, invitationId, true
}

func (h *TripInvitationHandler) writeAudit(ctx *gin.Context, action, message, tripId, invitationId string) {
	handlercommon.WriteAudit(ctx, h.AuditService, domainaudit.AuditEvent{
		Action: action, Resource: "trip_invitation", ResourceID: invitationId,
		Status: domainaudit.StatusSuccess, Message: message, Metadata: map[string]any{"trip_id": tripId},
	}, auditScope)
}

func handleServiceError(ctx *gin.Context, logId uuid.UUID, err error) {
	message := err.Error()
	if token := ctx.GetString("invitation_token"); token != "" {
		message = strings.ReplaceAll(message, token, "[redacted]")
	}
	logger.WriteLogWithContext(ctx, logger.LogLevelError, fmt.Sprintf("[TripInvitationHandler] Error: %+v", message))
	if handlercommon.HandleTripAccessError(ctx, logId, err) {
		return
	}
	code, message := invitationErrorResponse(err)
	if code == http.StatusInternalServerError {
		ctx.JSON(code, response.InternalServerError(logId))
		return
	}
	ctx.JSON(code, response.Response(code, message, logId, nil))
}

func invitationErrorResponse(err error) (int, string) {
	switch {
	case errors.Is(err, serviceshared.ErrTripNotFound):
		return http.StatusNotFound, "Trip not found"
	case errors.Is(err, servicetripinvitation.ErrInvitationNotFound):
		return http.StatusNotFound, "Invitation not found"
	case errors.Is(err, servicetripinvitation.ErrEmailNotVerified):
		return http.StatusForbidden, "Your email address must be verified before accepting this invitation"
	case errors.Is(err, servicetripinvitation.ErrEmailMismatch):
		return http.StatusForbidden, "This invitation was sent to a different email"
	case errors.Is(err, servicetripinvitation.ErrInvitationExpired):
		return http.StatusGone, "Invitation expired"
	case errors.Is(err, servicetripinvitation.ErrInvalidEmail):
		return http.StatusBadRequest, "Invalid invitation email"
	case errors.Is(err, servicetripinvitation.ErrInvalidRole):
		return http.StatusBadRequest, "Invitation role must be viewer or editor"
	case errors.Is(err, servicetripinvitation.ErrSelfInvite):
		return http.StatusBadRequest, "You cannot invite yourself"
	case errors.Is(err, servicetripinvitation.ErrMemberExists):
		return http.StatusConflict, "User is already a member of this trip"
	case errors.Is(err, servicetripinvitation.ErrResendCooldown):
		return http.StatusTooManyRequests, "Wait 60 seconds before resending this invitation"
	case errors.Is(err, servicetripinvitation.ErrPendingLimit):
		return http.StatusTooManyRequests, "This trip has reached its pending invitation limit"
	case errors.Is(err, servicetripinvitation.ErrSendLimit):
		return http.StatusTooManyRequests, "Hourly invitation send limit reached"
	case errors.Is(err, servicetripinvitation.ErrInvitationDeliveryFailed):
		return http.StatusBadGateway, "Invitation email delivery failed"
	case errors.Is(err, servicetripinvitation.ErrInvitationNotConfigured):
		return http.StatusServiceUnavailable, "Invitation email not configured"
	default:
		return http.StatusInternalServerError, ""
	}
}
