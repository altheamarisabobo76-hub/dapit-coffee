package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.ActivityLogResponse;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.repository.ActivityLogRepository;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.lang.management.ManagementFactory;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SystemService {

    private final DataSource dataSource;
    private final ConnectionFactory rabbitConnectionFactory;
    private final ActivityLogRepository activityLogRepository;
    private final DtoMapper mapper;
    private final ActivityLogService activityLogService;

    @Value("${app.rabbitmq.enabled:true}")
    private boolean rabbitEnabled;

    @Value("${spring.rabbitmq.host:localhost}")
    private String rabbitHost;

    @Value("${spring.rabbitmq.port:5672}")
    private int rabbitPort;

    public SystemService(DataSource dataSource,
                         ConnectionFactory rabbitConnectionFactory,
                         ActivityLogRepository activityLogRepository,
                         DtoMapper mapper,
                         ActivityLogService activityLogService) {
        this.dataSource = dataSource;
        this.rabbitConnectionFactory = rabbitConnectionFactory;
        this.activityLogRepository = activityLogRepository;
        this.mapper = mapper;
        this.activityLogService = activityLogService;
    }

    public Map<String, Object> health() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", "UP");
        result.put("timestamp", LocalDateTime.now());
        result.put("application", "Dapit Coffee API");
        result.put("version", "1.0.0");
        result.put("javaVersion", System.getProperty("java.version"));
        result.put("operatingSystem", System.getProperty("os.name") + " " + System.getProperty("os.arch"));
        result.put("processors", Runtime.getRuntime().availableProcessors());
        result.put("uptimeSeconds", ManagementFactory.getRuntimeMXBean().getUptime() / 1000);
        result.put("heapUsedMb", (Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory()) / (1024 * 1024));
        result.put("heapMaxMb", Runtime.getRuntime().maxMemory() / (1024 * 1024));
        result.put("apiStatus", "UP");
        result.put("activityLast24h", activityLogRepository.countByCreatedAtAfter(LocalDateTime.now().minusHours(24)));
        result.put("database", databaseHealth());
        result.put("rabbitmq", rabbitHealth());
        result.put("backup", backupInfo());
        return result;
    }

    private Map<String, Object> databaseHealth() {
        Map<String, Object> db = new LinkedHashMap<>();
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData meta = connection.getMetaData();
            db.put("status", "UP");
            db.put("product", meta.getDatabaseProductName());
            db.put("version", meta.getDatabaseProductVersion());
            db.put("driver", meta.getDriverName());
            db.put("url", meta.getURL());
            db.put("readOnly", connection.isReadOnly());
        } catch (Exception ex) {
            db.put("status", "DOWN");
            db.put("message", ex.getMessage());
        }
        return db;
    }

    private Map<String, Object> rabbitHealth() {
        Map<String, Object> rabbit = new LinkedHashMap<>();
        rabbit.put("enabled", rabbitEnabled);
        rabbit.put("host", rabbitHost);
        rabbit.put("port", rabbitPort);
        if (!rabbitEnabled) {
            rabbit.put("status", "DISABLED");
            rabbit.put("mode", "Local fallback - notifications are persisted directly to MySQL");
            return rabbit;
        }
        org.springframework.amqp.rabbit.connection.Connection connection = null;
        try {
            connection = rabbitConnectionFactory.createConnection();
            rabbit.put("status", connection.isOpen() ? "UP" : "DOWN");
            rabbit.put("mode", "Event-driven notifications via RabbitMQ");
            rabbit.put("server", connection.getDelegate().getServerProperties().get("version"));
        } catch (Exception ex) {
            rabbit.put("status", "DOWN");
            rabbit.put("mode", "Local fallback active - notifications are persisted directly to MySQL");
            rabbit.put("message", ex.getMessage());
        } finally {
            if (connection != null) {
                try {
                    connection.close();
                } catch (Exception ignored) {
                    // connection already closed
                }
            }
        }
        return rabbit;
    }

    public Map<String, Object> backupInfo() {
        Map<String, Object> backup = new LinkedHashMap<>();
        backup.put("database", "dapit_coffee_shop");
        backup.put("status", "Managed manually");
        backup.put("recommendedCommand",
                "\"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe\" -u root -p --databases dapit_coffee_shop > dapit_coffee_backup.sql");
        backup.put("restoreCommand",
                "\"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe\" -u root -p < dapit_coffee_backup.sql");
        backup.put("note", "Schedule database dumps with Windows Task Scheduler and store them outside the project folder.");
        backup.put("lastBackupLogged", activityLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 50))
                .stream().filter(l -> "BACKUP_RECORDED".equals(l.getAction()))
                .findFirst().map(l -> l.getCreatedAt()).orElse(null));
        return backup;
    }

    public Map<String, Object> recordBackup(String note) {
        activityLogService.logCurrent("BACKUP_RECORDED",
                note == null || note.isBlank() ? "Backup information reviewed by system administrator." : note.trim());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Backup record saved to the activity log.");
        result.put("backup", backupInfo());
        return result;
    }

    public List<ActivityLogResponse> activityLogs() {
        return activityLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 200)).stream()
                .map(mapper::activity).toList();
    }

    public List<ActivityLogResponse> systemLogs() {
        return activityLogs();
    }
}
