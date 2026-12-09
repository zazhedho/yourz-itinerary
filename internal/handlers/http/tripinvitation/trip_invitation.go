package handlertripinvitation

import (
	"net/http"

	"yourz-itinerary/internal/authscope"
	domainaudit "yourz-itinerary/internal/domain/audit"
	"yourz-itinerary/internal/dto"
	handlercommon "yourz-itinerary/internal/handlers/http/common"
	interfaceaudit "yourz-itinerary/internal/interfaces/audit"
	interfacetripinvitation "yourz-itinerary/internal/interfaces/tripinvitation"
	"yourz-itinerary/pkg/response"
	"yourz-itinerary/utils"

	"github.com/gin-gonic/gin"
)

const auditScope = "TripInvitationHandler"

type TripInvitationHandler struct {
	Service      interfacetripinvitation.ServiceTripInvitationInterface
	AuditService interfaceaudit.ServiceAuditInterface
}

func NewTripInvitationHandler(service interfacetripinvitation.ServiceTripInvitationInterface, audit interfaceaudit.ServiceAuditInterface) *TripInvitationHandler {
	return &TripInvitationHandler{Service: service, AuditService: audit}
}

func (h *TripInvitationHandler) Create(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	tripId, err := utils.ValidateUUID(ctx, logId)
	if err != nil {
		return
	}

	var req dto.CreateInvitationRequest
	if !handlercommon.BindJSON(ctx, logId, &req) {
		return
	}
	reqCtx := ctx.Request.Context()
	data, err := h.Service.Create(reqCtx, authscope.FromContext(reqCtx).UserID, tripId, req)
	if err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	action, message := domainaudit.ActionCreate, "Invitation created"
	if data.Resent {
		action, message = domainaudit.ActionUpdate, messageInvitationResent
	}
	h.writeAudit(ctx, action, message, tripId, data.Id)
	ctx.JSON(http.StatusCreated, response.Response(http.StatusCreated, message, logId, data))
}

func (h *TripInvitationHandler) List(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	tripId, err := utils.ValidateUUID(ctx, logId)
	if err != nil {
		return
	}
	reqCtx := ctx.Request.Context()
	data, err := h.Service.List(reqCtx, authscope.FromContext(reqCtx).UserID, tripId)
	if err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	ctx.JSON(http.StatusOK, response.Response(http.StatusOK, "Invitations listed", logId, data))
}

func (h *TripInvitationHandler) Resend(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	tripId, invitationId, ok := invitationPath(ctx, logId)
	if !ok {
		return
	}
	reqCtx := ctx.Request.Context()
	data, err := h.Service.Resend(reqCtx, authscope.FromContext(reqCtx).UserID, tripId, invitationId)
	if err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	h.writeAudit(ctx, domainaudit.ActionUpdate, messageInvitationResent, tripId, invitationId)
	ctx.JSON(http.StatusOK, response.Response(http.StatusOK, messageInvitationResent, logId, data))
}

func (h *TripInvitationHandler) Revoke(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	tripId, invitationId, ok := invitationPath(ctx, logId)
	if !ok {
		return
	}
	reqCtx := ctx.Request.Context()
	if err := h.Service.Revoke(reqCtx, authscope.FromContext(reqCtx).UserID, tripId, invitationId); err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	h.writeAudit(ctx, domainaudit.ActionDelete, "Invitation revoked", tripId, invitationId)
	ctx.JSON(http.StatusOK, response.Response(http.StatusOK, "Invitation revoked", logId, nil))
}

func (h *TripInvitationHandler) Preview(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	var req dto.InvitationTokenRequest
	if !handlercommon.BindJSON(ctx, logId, &req) {
		return
	}
	ctx.Set("invitation_token", req.Token)
	data, err := h.Service.Preview(ctx.Request.Context(), req.Token)
	if err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	ctx.JSON(http.StatusOK, response.Response(http.StatusOK, "Invitation preview", logId, data))
}

func (h *TripInvitationHandler) Accept(ctx *gin.Context) {
	logId := utils.GenerateLogId(ctx)
	var req dto.InvitationTokenRequest
	if !handlercommon.BindJSON(ctx, logId, &req) {
		return
	}
	reqCtx := ctx.Request.Context()
	ctx.Set("invitation_token", req.Token)
	data, err := h.Service.Accept(reqCtx, authscope.FromContext(reqCtx).UserID, req.Token)
	if err != nil {
		handleServiceError(ctx, logId, err)
		return
	}
	if data.AcceptedNow {
		h.writeAudit(ctx, domainaudit.ActionUpdate, "Invitation accepted", data.TripId, data.InvitationId)
	}
	ctx.JSON(http.StatusOK, response.Response(http.StatusOK, "Invitation accepted", logId, data))
}
