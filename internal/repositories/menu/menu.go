package repositorymenu

import (
	"context"
	"sort"
	domainmenu "yourz-itinerary/internal/domain/menu"
	interfacemenu "yourz-itinerary/internal/interfaces/menu"
	repositorygeneric "yourz-itinerary/internal/repositories/generic"
	"yourz-itinerary/pkg/filter"
	"yourz-itinerary/utils"

	"gorm.io/gorm"
)

type repo struct {
	*repositorygeneric.GenericRepository[domainmenu.MenuItem]
}

func NewMenuRepo(db *gorm.DB) interfacemenu.RepoMenuInterface {
	return &repo{GenericRepository: repositorygeneric.New[domainmenu.MenuItem](db)}
}

func (r *repo) GetByName(ctx context.Context, name string) (ret domainmenu.MenuItem, err error) {
	return r.GetOneByField(ctx, "name", name)
}

func (r *repo) GetAll(ctx context.Context, params filter.BaseParams) (ret []domainmenu.MenuItem, totalData int64, err error) {
	return r.GenericRepository.GetAll(ctx, params, repositorygeneric.QueryOptions{
		Search:         repositorygeneric.BuildSearchFunc("name", "display_name", "path"),
		AllowedFilters: []string{"id", "name", "display_name", "path", "parent_id", "order_index", "is_active", "created_at", "updated_at"},
		AllowedOrderColumns: []string{
			"name",
			"display_name",
			"path",
			"order_index",
			"created_at",
			"updated_at",
		},
	})
}

func (r *repo) GetActiveMenus(ctx context.Context) (ret []domainmenu.MenuItem, err error) {
	if err = r.DB.WithContext(ctx).Where("is_active = ?", true).Order("order_index ASC").Find(&ret).Error; err != nil {
		return nil, err
	}
	return ret, nil
}

func (r *repo) GetUserMenus(ctx context.Context, userId string) (ret []domainmenu.MenuItem, err error) {
	var user struct {
		RoleId *string
		Role   string
	}
	if err = r.DB.WithContext(ctx).Table("users").Select("role_id, role").Where("id = ?", userId).First(&user).Error; err != nil {
		return nil, err
	}

	if user.Role == utils.RoleSuperAdmin {
		return r.GetActiveMenus(ctx)
	}

	if user.RoleId == nil || *user.RoleId == "" {
		return []domainmenu.MenuItem{}, nil
	}
	return r.getMenusForRole(ctx, *user.RoleId)
}

func (r *repo) getMenusForRole(ctx context.Context, roleID string) (ret []domainmenu.MenuItem, err error) {
	query := `
		SELECT DISTINCT m.*
		FROM menu_items m
		INNER JOIN permissions p ON p.resource = m.name
		INNER JOIN role_permissions rp ON rp.permission_id = p.id
		WHERE rp.role_id = ?
		  AND m.is_active = true
		  AND m.deleted_at IS NULL
		  AND p.deleted_at IS NULL
		ORDER BY m.order_index ASC
	`
	if err = r.DB.WithContext(ctx).Raw(query, roleID).Scan(&ret).Error; err != nil {
		return nil, err
	}

	ret, err = r.appendActiveParents(ctx, ret)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(ret, func(i, j int) bool {
		if ret[i].OrderIndex == ret[j].OrderIndex {
			return ret[i].DisplayName < ret[j].DisplayName
		}
		return ret[i].OrderIndex < ret[j].OrderIndex
	})
	return ret, nil
}

func (r *repo) appendActiveParents(ctx context.Context, ret []domainmenu.MenuItem) ([]domainmenu.MenuItem, error) {
	menuByID := make(map[string]domainmenu.MenuItem, len(ret))
	pendingParentIDs := make([]string, 0)
	for _, menu := range ret {
		menuByID[menu.Id] = menu
		if parentID, missing := missingMenuParentID(menu, menuByID); missing {
			pendingParentIDs = append(pendingParentIDs, parentID)
		}
	}

	for len(pendingParentIDs) > 0 {
		parentMenus, err := r.activeMenusByIDs(ctx, pendingParentIDs)
		if err != nil {
			return nil, err
		}
		ret, pendingParentIDs = appendMenusAndParents(ret, parentMenus, menuByID)
	}

	return ret, nil
}

func (r *repo) activeMenusByIDs(ctx context.Context, ids []string) ([]domainmenu.MenuItem, error) {
	var menus []domainmenu.MenuItem
	err := r.DB.WithContext(ctx).
		Where("id IN ? AND is_active = ? AND deleted_at IS NULL", ids, true).
		Find(&menus).Error
	return menus, err
}

func appendMenusAndParents(ret, parentMenus []domainmenu.MenuItem, menuByID map[string]domainmenu.MenuItem) ([]domainmenu.MenuItem, []string) {
	nextParentIDs := make([]string, 0)
	for _, menu := range parentMenus {
		if _, exists := menuByID[menu.Id]; exists {
			continue
		}

		menuByID[menu.Id] = menu
		ret = append(ret, menu)

		if parentID, missing := missingMenuParentID(menu, menuByID); missing {
			nextParentIDs = append(nextParentIDs, parentID)
		}
	}
	return ret, nextParentIDs
}

func missingMenuParentID(menu domainmenu.MenuItem, menuByID map[string]domainmenu.MenuItem) (string, bool) {
	if menu.ParentId == nil || *menu.ParentId == "" {
		return "", false
	}
	parentID := *menu.ParentId
	_, exists := menuByID[parentID]
	return parentID, !exists
}
