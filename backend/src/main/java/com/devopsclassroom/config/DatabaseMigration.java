package com.devopsclassroom.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Ajustes compatíveis para bancos existentes criados antes do perfil com foto. */
@Component
public class DatabaseMigration implements ApplicationRunner {
    private final JdbcTemplate jdbcTemplate;

    public DatabaseMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        // PostgreSQL permite ampliar varchar para TEXT sem perda dos valores atuais.
        jdbcTemplate.execute("ALTER TABLE usuarios ALTER COLUMN avatar TYPE TEXT");
    }
}
