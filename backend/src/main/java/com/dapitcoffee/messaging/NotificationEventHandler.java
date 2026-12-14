package com.dapitcoffee.messaging;

import com.dapitcoffee.entity.Notification;
import com.dapitcoffee.entity.NotificationType;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.repository.NotificationRepository;
import com.dapitcoffee.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationEventHandler {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventHandler.class);

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationWebSocketHandler webSocketHandler;

    public NotificationEventHandler(NotificationRepository notificationRepository,
                                    UserRepository userRepository,
                                    NotificationWebSocketHandler webSocketHandler) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.webSocketHandler = webSocketHandler;
    }

    @Transactional
    public void handle(NotificationEvent event) {
        if (event == null || event.recipientIds() == null || event.recipientIds().isEmpty()) {
            return;
        }
        List<User> recipients = userRepository.findAllById(event.recipientIds());
        NotificationType type;
        try {
            type = NotificationType.valueOf(event.type());
        } catch (Exception ex) {
            type = NotificationType.SYSTEM;
        }
        for (User recipient : recipients) {
            Notification notification = new Notification();
            notification.setRecipient(recipient);
            notification.setTitle(event.title());
            notification.setMessage(event.message());
            notification.setType(type);
            notification.setLink(event.link());
            notificationRepository.save(notification);
            webSocketHandler.push(recipient.getId(), notification);
        }
        log.debug("Processed notification event '{}' for {} recipient(s)", event.title(), recipients.size());
    }
}
