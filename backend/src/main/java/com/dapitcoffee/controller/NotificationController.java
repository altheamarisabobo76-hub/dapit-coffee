package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.MessageResponse;
import com.dapitcoffee.dto.ApiDtos.NotificationResponse;
import com.dapitcoffee.dto.ApiDtos.UnreadCountResponse;
import com.dapitcoffee.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<NotificationResponse> list() {
        return notificationService.mine();
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse unreadCount() {
        return notificationService.unreadCount();
    }

    @PutMapping("/{id}/read")
    public NotificationResponse markRead(@PathVariable Long id) {
        return notificationService.markRead(id);
    }

    @PutMapping("/read-all")
    public MessageResponse markAllRead() {
        return notificationService.markAllRead();
    }
}
