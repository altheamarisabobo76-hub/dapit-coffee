package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.service.SystemService;
import com.dapitcoffee.service.UserAdminService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sysadmin")
public class SystemAdminController {

    private final SystemService systemService;
    private final UserAdminService userAdminService;

    public SystemAdminController(SystemService systemService, UserAdminService userAdminService) {
        this.systemService = systemService;
        this.userAdminService = userAdminService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return systemService.health();
    }

    @GetMapping("/activity-logs")
    public List<ActivityLogResponse> activityLogs() {
        return systemService.activityLogs();
    }

    @GetMapping("/system-logs")
    public List<ActivityLogResponse> systemLogs() {
        return systemService.systemLogs();
    }

    @GetMapping("/users")
    public List<UserResponse> users() {
        return userAdminService.allUsers();
    }

    @PutMapping("/users/{id}/role")
    public UserResponse updateRole(@PathVariable Long id, @Valid @RequestBody RoleUpdateRequest request) {
        return userAdminService.updateRole(id, request);
    }

    @PutMapping("/users/{id}/status")
    public UserResponse updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest request) {
        return userAdminService.updateStatus(id, request);
    }

    @GetMapping("/backup")
    public Map<String, Object> backup() {
        return systemService.backupInfo();
    }

    @PostMapping("/backup")
    public Map<String, Object> recordBackup(@RequestParam(required = false) String note) {
        return systemService.recordBackup(note);
    }
}
