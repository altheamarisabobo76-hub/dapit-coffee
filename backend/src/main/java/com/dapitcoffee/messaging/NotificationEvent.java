package com.dapitcoffee.messaging;

import java.io.Serializable;
import java.util.List;

/**
 * Domain notification event published to RabbitMQ. When the broker is unavailable the
 * application processes the same event locally so notifications are never lost.
 */
public record NotificationEvent(
        List<Long> recipientIds,
        String title,
        String message,
        String type,
        String link
) implements Serializable {
}
