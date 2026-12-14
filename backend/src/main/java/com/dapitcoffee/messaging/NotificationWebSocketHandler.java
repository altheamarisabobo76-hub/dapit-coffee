package com.dapitcoffee.messaging;

import com.dapitcoffee.dto.ApiDtos.NotificationResponse;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.Notification;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.repository.UserRepository;
import com.dapitcoffee.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Pushes persisted notifications to the signed-in user in real time.
 *
 * <p>The browser connects to {@code /ws/notifications?token=<jwt>}. The JWT is validated before the
 * session is registered so that a socket can never receive another customer's notifications.</p>
 */
@Component
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(NotificationWebSocketHandler.class);

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final DtoMapper mapper;
    private final ObjectMapper objectMapper;
    private final Map<Long, Set<WebSocketSession>> sessions = new ConcurrentHashMap<>();

    public NotificationWebSocketHandler(JwtService jwtService,
                                        UserRepository userRepository,
                                        DtoMapper mapper,
                                        ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Long userId = resolveUserId(session);
        if (userId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Invalid or expired token"));
            return;
        }
        sessions.computeIfAbsent(userId, key -> ConcurrentHashMap.newKeySet()).add(session);
        Map<String, Object> hello = new LinkedHashMap<>();
        hello.put("type", "CONNECTED");
        hello.put("userId", userId);
        send(session, hello);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.values().forEach(set -> set.remove(session));
        sessions.entrySet().removeIf(entry -> entry.getValue().isEmpty());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        log.debug("Notification socket error: {}", exception.getMessage());
        try {
            session.close(CloseStatus.SERVER_ERROR);
        } catch (Exception ignored) {
            // The socket is already gone.
        }
    }

    /** Called after a notification row has been persisted. */
    public void push(Long userId, Notification notification) {
        if (userId == null || notification == null) {
            return;
        }
        Set<WebSocketSession> userSessions = sessions.get(userId);
        if (userSessions == null || userSessions.isEmpty()) {
            return;
        }
        NotificationResponse dto = mapper.notification(notification);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "NOTIFICATION");
        payload.put("notification", dto);
        for (WebSocketSession session : userSessions) {
            if (session.isOpen()) {
                send(session, payload);
            }
        }
    }

    private void send(WebSocketSession session, Map<String, Object> payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            synchronized (session) {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(json));
                }
            }
        } catch (Exception ex) {
            log.debug("Unable to push notification: {}", ex.getMessage());
        }
    }

    private Long resolveUserId(WebSocketSession session) {
        try {
            URI uri = session.getUri();
            if (uri == null || uri.getQuery() == null) {
                return null;
            }
            String token = null;
            for (String part : uri.getQuery().split("&")) {
                int split = part.indexOf('=');
                if (split > 0 && "token".equals(part.substring(0, split))) {
                    token = java.net.URLDecoder.decode(part.substring(split + 1), java.nio.charset.StandardCharsets.UTF_8);
                }
            }
            if (token == null || token.isBlank()) {
                return null;
            }
            String email = jwtService.extractUsername(token);
            return userRepository.findByEmailIgnoreCase(email).filter(User::isActive).map(User::getId).orElse(null);
        } catch (Exception ex) {
            return null;
        }
    }
}
