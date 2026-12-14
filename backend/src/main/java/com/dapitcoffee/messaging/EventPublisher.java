package com.dapitcoffee.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EventPublisher {

    private static final Logger log = LoggerFactory.getLogger(EventPublisher.class);

    private final RabbitTemplate rabbitTemplate;
    private final NotificationEventHandler handler;
    private final boolean rabbitEnabled;

    @Value("${app.rabbitmq.exchange}")
    private String exchange;

    @Value("${app.rabbitmq.routing-key}")
    private String routingKey;

    public EventPublisher(RabbitTemplate rabbitTemplate,
                          NotificationEventHandler handler,
                          @Value("${app.rabbitmq.enabled:true}") boolean rabbitEnabled) {
        this.rabbitTemplate = rabbitTemplate;
        this.handler = handler;
        this.rabbitEnabled = rabbitEnabled;
    }

    public void publish(NotificationEvent event) {
        if (!rabbitEnabled) {
            handler.handle(event);
            return;
        }
        try {
            rabbitTemplate.convertAndSend(exchange, routingKey, event);
        } catch (AmqpException ex) {
            log.warn("RabbitMQ unavailable ({}). Processing notification locally.", ex.getMessage());
            handler.handle(event);
        }
    }
}
