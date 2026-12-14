package com.dapitcoffee.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

@Configuration
public class RabbitConfig {

    @Value("${app.rabbitmq.exchange}")
    private String exchangeName;

    @Value("${app.rabbitmq.queue}")
    private String queueName;

    @Value("${app.rabbitmq.routing-key}")
    private String routingKey;

    @Bean
    public TopicExchange dapitExchange() {
        return new TopicExchange(exchangeName, true, false);
    }

    @Bean
    public Queue dapitNotificationQueue() {
        return QueueBuilder.durable(queueName)
                .withArguments(Map.of(
                        "x-dead-letter-exchange", "",
                        "x-dead-letter-routing-key", queueName + ".dead"
                ))
                .build();
    }

    @Bean
    public Queue dapitNotificationDeadLetterQueue() {
        return QueueBuilder.durable(queueName + ".dead").build();
    }

    @Bean
    public Binding dapitNotificationBinding(Queue dapitNotificationQueue, TopicExchange dapitExchange) {
        return BindingBuilder.bind(dapitNotificationQueue).to(dapitExchange).with(routingKey);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
