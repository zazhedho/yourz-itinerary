package repositorylocation

import (
	"context"
	"time"
	domainlocation "yourz-itinerary/internal/domain/location"
	interfacelocation "yourz-itinerary/internal/interfaces/location"
	"yourz-itinerary/utils"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const nameOrder = "name ASC"
const activeCodeCondition = "code = ? AND deleted_at IS NULL"

type repo struct {
	DB *gorm.DB
}

func NewLocationRepo(db *gorm.DB) interfacelocation.RepoLocationInterface {
	return &repo{DB: db}
}

func (r *repo) ListProvinces(ctx context.Context) (ret []domainlocation.Province, err error) {
	err = r.DB.WithContext(ctx).Where("deleted_at IS NULL").Order(nameOrder).Find(&ret).Error
	return
}

func (r *repo) ListCitiesByProvince(ctx context.Context, provinceCode string) (ret []domainlocation.City, err error) {
	err = r.DB.WithContext(ctx).Where("province_code = ? AND deleted_at IS NULL", provinceCode).Order(nameOrder).Find(&ret).Error
	return
}

func (r *repo) ListDistrictsByCity(ctx context.Context, cityCode string) (ret []domainlocation.District, err error) {
	err = r.DB.WithContext(ctx).Where("city_code = ? AND deleted_at IS NULL", cityCode).Order(nameOrder).Find(&ret).Error
	return
}

func (r *repo) ListVillagesByDistrict(ctx context.Context, districtCode string) (ret []domainlocation.Village, err error) {
	err = r.DB.WithContext(ctx).Where("district_code = ? AND deleted_at IS NULL", districtCode).Order(nameOrder).Find(&ret).Error
	return
}

func (r *repo) GetProvinceByCode(ctx context.Context, code string) (domainlocation.Province, error) {
	return getByCode[domainlocation.Province](ctx, r, code)
}

func (r *repo) GetCityByCode(ctx context.Context, code string) (domainlocation.City, error) {
	return getByCode[domainlocation.City](ctx, r, code)
}

func (r *repo) GetDistrictByCode(ctx context.Context, code string) (domainlocation.District, error) {
	return getByCode[domainlocation.District](ctx, r, code)
}

func getByCode[T any](ctx context.Context, r *repo, code string) (ret T, err error) {
	err = r.DB.WithContext(ctx).Where(activeCodeCondition, code).First(&ret).Error
	return ret, err
}

func (r *repo) UpsertProvinces(ctx context.Context, items []domainlocation.Province) error {
	return r.upsert(ctx, "code", items)
}

func (r *repo) UpsertCities(ctx context.Context, items []domainlocation.City) error {
	return r.upsert(ctx, "code", items)
}

func (r *repo) UpsertDistricts(ctx context.Context, items []domainlocation.District) error {
	return r.upsert(ctx, "code", items)
}

func (r *repo) UpsertVillages(ctx context.Context, items []domainlocation.Village) error {
	return r.upsert(ctx, "code", items)
}

func (r *repo) CreateSyncJob(ctx context.Context, job *domainlocation.SyncJob) error {
	return r.DB.WithContext(ctx).Create(job).Error
}

func (r *repo) UpdateSyncJob(ctx context.Context, job *domainlocation.SyncJob) error {
	return r.DB.WithContext(ctx).Save(job).Error
}

func (r *repo) GetSyncJobByID(ctx context.Context, id string) (ret domainlocation.SyncJob, err error) {
	err = r.DB.WithContext(ctx).Where("id = ?", id).First(&ret).Error
	return
}

func (r *repo) GetActiveSyncJob(ctx context.Context) (ret domainlocation.SyncJob, err error) {
	err = r.DB.WithContext(ctx).
		Where("status IN ?", []string{"queued", "running"}).
		Order("created_at ASC").
		First(&ret).Error
	return
}

func (r *repo) FailActiveSyncJobs(ctx context.Context, message string) error {
	now := time.Now()
	return r.DB.WithContext(ctx).Model(&domainlocation.SyncJob{}).
		Where("status IN ?", []string{"queued", "running"}).
		Updates(map[string]interface{}{
			"status":        "failed",
			"message":       "Location sync interrupted",
			"error_message": message,
			"finished_at":   now,
			"updated_at":    now,
		}).Error
}

func (r *repo) upsert(ctx context.Context, conflictColumn string, values interface{}) error {
	now := time.Now()

	switch items := values.(type) {
	case []domainlocation.Province:
		for i := range items {
			prepareUpsertMetadata(&items[i].ID, &items[i].CreatedAt, &items[i].UpdatedAt, &now)
		}
		return r.upsertRows(ctx, conflictColumn, []string{"name", "updated_at", "deleted_at"}, &items)
	case []domainlocation.City:
		for i := range items {
			prepareUpsertMetadata(&items[i].ID, &items[i].CreatedAt, &items[i].UpdatedAt, &now)
		}
		return r.upsertRows(ctx, conflictColumn, []string{"province_code", "name", "updated_at", "deleted_at"}, &items)
	case []domainlocation.District:
		for i := range items {
			prepareUpsertMetadata(&items[i].ID, &items[i].CreatedAt, &items[i].UpdatedAt, &now)
		}
		return r.upsertRows(ctx, conflictColumn, []string{"city_code", "name", "updated_at", "deleted_at"}, &items)
	case []domainlocation.Village:
		for i := range items {
			prepareUpsertMetadata(&items[i].ID, &items[i].CreatedAt, &items[i].UpdatedAt, &now)
		}
		return r.upsertRows(ctx, conflictColumn, []string{"district_code", "name", "updated_at", "deleted_at"}, &items)
	default:
		return nil
	}
}

func prepareUpsertMetadata(id *string, createdAt *time.Time, updatedAt **time.Time, now *time.Time) {
	if *id == "" {
		*id = utils.CreateUUID()
	}
	if createdAt.IsZero() {
		*createdAt = *now
	}
	*updatedAt = now
}

func (r *repo) upsertRows(ctx context.Context, conflictColumn string, updateColumns []string, values interface{}) error {
	return r.DB.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: conflictColumn}},
		DoUpdates: clause.AssignmentColumns(updateColumns),
	}).Create(values).Error
}
