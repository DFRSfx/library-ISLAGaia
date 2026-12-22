const Setting = require('../models/Setting');

class SettingsCache {
    constructor() {
        this.cache = null;
        this.lastRefresh = null;
        this.refreshInProgress = false;
    }

    async init() {
        await this.refresh();
        console.log('[SettingsCache] Initialized with', Object.keys(this.cache || {}).length, 'settings');
    }

    async refresh() {
        if (this.refreshInProgress) {
            console.log('[SettingsCache] Refresh already in progress, skipping...');
            return;
        }

        this.refreshInProgress = true;
        try {
            const settings = await Setting.findAll();
            this.cache = {};

            settings.forEach(s => {
                this.cache[s.setting_key] = s.setting_value;
            });

            this.lastRefresh = new Date();
            console.log('[SettingsCache] Refreshed at', this.lastRefresh.toISOString());
        } catch (error) {
            console.error('[SettingsCache] Refresh failed:', error);
            throw error;
        } finally {
            this.refreshInProgress = false;
        }
    }

    get(key, defaultValue = null) {
        if (!this.cache) {
            console.warn('[SettingsCache] Cache not initialized, returning default');
            return defaultValue;
        }
        return this.cache[key] ?? defaultValue;
    }

    getAll() {
        if (!this.cache) {
            console.warn('[SettingsCache] Cache not initialized, returning empty object');
            return {};
        }
        return { ...this.cache };
    }

    async set(key, value) {
        // Update cache immediately (optimistic update)
        if (this.cache) {
            this.cache[key] = value;
            console.log('[SettingsCache] Optimistic update:', key, '=', value);
        }

        // Trigger full refresh in background to ensure consistency
        this.refresh().catch(err => {
            console.error('[SettingsCache] Background refresh failed:', err);
        });
    }
}

// Singleton instance
const settingsCacheInstance = new SettingsCache();

module.exports = settingsCacheInstance;
