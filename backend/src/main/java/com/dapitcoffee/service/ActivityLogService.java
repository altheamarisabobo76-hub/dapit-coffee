package com.dapitcoffee.service;

import com.dapitcoffee.entity.ActivityLog;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.repository.ActivityLogRepository;
import com.dapitcoffee.security.CurrentUserService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class ActivityLogService {

    private final ActivityLogRepository repository;
    private final CurrentUserService currentUserService;

    public ActivityLogService(ActivityLogRepository repository, CurrentUserService currentUserService) {
        this.repository = repository;
        this.currentUserService = currentUserService;
    }

    public void log(User user, String action, String details) {
        ActivityLog log = new ActivityLog();
        log.setUser(user);
        log.setAction(action);
        log.setDetails(details);
        log.setIpAddress(clientIp());
        repository.save(log);
    }

    public void logCurrent(String action, String details) {
        currentUserService.currentUser().ifPresent(user -> log(user, action, details));
    }

    private String clientIp() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) {
                return "system";
            }
            HttpServletRequest request = attributes.getRequest();
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        } catch (Exception ex) {
            return "system";
        }
    }
}
