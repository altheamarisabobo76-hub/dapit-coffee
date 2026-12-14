package com.dapitcoffee.messaging;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class NotificationEventListener {

    private final NotificationEventHandler handler;

    public NotificationEventListener(NotificationEventHandler handler) {
        this.handler = handler;
    }

    @RabbitListener(queues = "${app.rabbitmq.queue}")
    public void onNotification(NotificationEvent event) {
        handler.handle(event);
    }
}
