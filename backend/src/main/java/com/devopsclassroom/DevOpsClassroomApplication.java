package com.devopsclassroom;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.time.ZoneId;
import java.util.TimeZone;

@SpringBootApplication
public class DevOpsClassroomApplication {
    public static void main(String[] args) {
        String configuredTimeZone = System.getenv("APP_TIME_ZONE");
        String timeZone = configuredTimeZone == null || configuredTimeZone.isBlank()
                ? "America/Sao_Paulo" : configuredTimeZone.trim();
        System.setProperty("user.timezone", timeZone);
        TimeZone.setDefault(TimeZone.getTimeZone(ZoneId.of(timeZone)));
        SpringApplication.run(DevOpsClassroomApplication.class, args);
    }
}
