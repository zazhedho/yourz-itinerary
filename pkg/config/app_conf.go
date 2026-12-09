package config

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"time"
	"yourz-itinerary/pkg/logger"
	"yourz-itinerary/utils"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/spf13/viper"
)

func GetAppConf(key string, def interface{}, rdbCache *redis.Client) interface{} {
	if consul := utils.GetEnv("CONSUL", ""); consul != "" {
		appConf, cache, getNewConfig := loadConsulAppConfig(consul, rdbCache)
		applyAppConfig(appConf, cache, getNewConfig, rdbCache)
	} else {
		applyAppConfig(loadLocalAppConfig(), false, false, nil)
	}

	return utils.GetEnv(key, def)
}

func loadConsulAppConfig(consul string, rdbCache *redis.Client) (map[string]string, bool, bool) {
	cache := utils.NormalizeKey(utils.GetEnv("CACHE", "")) == "on" && rdbCache != nil
	appConf := make(map[string]string)
	getNewConfig := !cache
	if cache {
		appConf, getNewConfig = readCachedAppConfig(rdbCache, appConf)
	}
	if getNewConfig {
		appConf = loadRemoteAppConfig(consul, appConf)
	}
	return appConf, cache, getNewConfig
}

func readCachedAppConfig(rdbCache *redis.Client, appConf map[string]string) (map[string]string, bool) {
	jsonAppConf, err := rdbCache.Get(context.Background(), utils.RedisAppConf).Result()
	if err != nil {
		return appConf, errors.Is(err, redis.Nil)
	}
	if err := json.Unmarshal([]byte(jsonAppConf), &appConf); err != nil {
		logger.WriteLog(logger.LogLevelError, fmt.Sprintf("utils.GetAppConf; Unmarshal conf from cache; %s; error: %+v;", jsonAppConf, err))
		return appConf, true
	}
	return appConf, false
}

func loadRemoteAppConfig(consul string, appConf map[string]string) map[string]string {
	consulPath := fmt.Sprintf("%s/%s", utils.GetEnv("CONSUL_PATH", ""), utils.GetEnv("APP_ENV", ""))
	runtimeViper := viper.New()
	if err := runtimeViper.AddRemoteProvider("consul", consul, consulPath); err != nil {
		logger.WriteLog(logger.LogLevelError, fmt.Sprintf("utils.GetAppConf; AddRemoteProvider: %s/%s; error: %+v;", consul, consulPath, err))
	}
	runtimeViper.SetConfigType("json")
	if err := runtimeViper.ReadRemoteConfig(); err != nil {
		logger.WriteLog(logger.LogLevelError, fmt.Sprintf("utils.GetAppConf; Loading config: %s/%s; error: %+v;", consul, consulPath, err))
	} else if err := runtimeViper.Unmarshal(&appConf); err != nil {
		logger.WriteLog(logger.LogLevelError, fmt.Sprintf("utils.GetAppConf; Loading congif: %s/%s; error: unable to decode into map, %+v;", consul, consulPath, err))
	}
	return appConf
}

func loadLocalAppConfig() map[string]string {
	appConf := make(map[string]string)
	configName := "app"
	pathConfig := utils.GetEnv("APP_CONFIG", "")
	if pathConfig == "" {
		pathConfig = "config"
		configName = utils.GetEnv("APP_ENV", "")
	}

	viper.AddConfigPath(pathConfig)
	viper.SetConfigType("env")
	viper.SetConfigName(configName)
	if err := viper.ReadInConfig(); err != nil {
		logger.WriteLog(logger.LogLevelError, fmt.Sprintf("utils.GetAppConf; Loading config: %s - %s.env; error:  %+v;", pathConfig, configName, err))
	} else {
		_ = viper.Unmarshal(&appConf)
	}
	return appConf
}

func applyAppConfig(appConf map[string]string, cache, getNewConfig bool, rdbCache *redis.Client) {
	if len(appConf) > 0 {
		if _, ok := appConf["config_id"]; !ok {
			appConf["config_id"] = uuid.NewString()
		}

		if appConf["config_id"] != utils.GetEnv("CONFIG_ID", "") {
			for k, v := range appConf {
				os.Setenv(utils.NormalizeUpperKey(k), v)
			}
		}

		if cache && getNewConfig {
			go cacheAppConfig(rdbCache, appConf)
		}
	}
}

func cacheAppConfig(rdbCache *redis.Client, appConf map[string]string) {
	if cacheData, err := json.Marshal(appConf); err == nil {
		ttl := utils.GetEnv("TTL_CACHE_CONFIG_APP", time.Duration(60*60*24)) * time.Second
		_ = rdbCache.Set(context.Background(), utils.RedisAppConf, string(cacheData), ttl).Err()
	}
}
