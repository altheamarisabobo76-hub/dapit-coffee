package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.MessageResponse;
import com.dapitcoffee.dto.ApiDtos.SettingUpdateRequest;
import com.dapitcoffee.entity.SystemSetting;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.SystemSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SettingsService {

    private static final Set<String> PUBLIC_PREFIXES = Set.of("shop.", "gcash.", "order.");

    private final SystemSettingRepository repository;
    private final ActivityLogService activityLogService;

    public SettingsService(SystemSettingRepository repository, ActivityLogService activityLogService) {
        this.repository = repository;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public Map<String, String> publicSettings() {
        Map<String, String> map = new LinkedHashMap<>();
        for (SystemSetting setting : repository.findAllByOrderBySettingKeyAsc()) {
            if (PUBLIC_PREFIXES.stream().anyMatch(setting.getSettingKey()::startsWith)) {
                map.put(setting.getSettingKey(), setting.getSettingValue());
            }
        }
        return map;
    }

    @Transactional(readOnly = true)
    public List<SystemSetting> all() {
        return repository.findAllByOrderBySettingKeyAsc();
    }

    @Transactional(readOnly = true)
    public String get(String key, String fallback) {
        return repository.findBySettingKey(key).map(SystemSetting::getSettingValue).orElse(fallback);
    }

    @Transactional
    public MessageResponse update(SettingUpdateRequest request) {
        if (request.settings() == null || request.settings().isEmpty()) {
            throw ApiException.badRequest("No settings were provided.");
        }
        request.settings().forEach((key, value) -> {
            if (key == null || key.isBlank() || value == null) {
                return;
            }
            SystemSetting setting = repository.findBySettingKey(key).orElseGet(() -> {
                SystemSetting created = new SystemSetting();
                created.setSettingKey(key);
                created.setDescription("Added by administrator");
                return created;
            });
            setting.setSettingValue(value);
            repository.save(setting);
        });
        activityLogService.logCurrent("SETTINGS_UPDATED", "Updated " + request.settings().size() + " system setting(s)");
        return new MessageResponse("Settings saved successfully.");
    }
}
