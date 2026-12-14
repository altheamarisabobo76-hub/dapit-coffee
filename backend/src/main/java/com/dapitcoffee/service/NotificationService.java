package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.Notification;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.NotificationRepository;
import com.dapitcoffee.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CurrentUserService currentUserService;
    private final DtoMapper mapper;

    public NotificationService(NotificationRepository notificationRepository,
                               CurrentUserService currentUserService,
                               DtoMapper mapper) {
        this.notificationRepository = notificationRepository;
        this.currentUserService = currentUserService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> mine() {
        User user = currentUserService.requireUser();
        return notificationRepository.findByRecipient_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(mapper::notification).toList();
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse unreadCount() {
        User user = currentUserService.requireUser();
        return new UnreadCountResponse(notificationRepository.countByRecipient_IdAndIsReadFalse(user.getId()));
    }

    @Transactional
    public NotificationResponse markRead(Long id) {
        User user = currentUserService.requireUser();
        Notification notification = notificationRepository.findByIdAndRecipient_Id(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Notification not found."));
        notification.setRead(true);
        notificationRepository.save(notification);
        return mapper.notification(notification);
    }

    @Transactional
    public MessageResponse markAllRead() {
        User user = currentUserService.requireUser();
        int updated = notificationRepository.markAllRead(user.getId());
        return new MessageResponse(updated + " notification(s) marked as read.");
    }
}
