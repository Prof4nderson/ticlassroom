package com.devopsclassroom.repository;

import com.devopsclassroom.entity.EmailPin;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.Optional;

public interface EmailPinRepository extends JpaRepository<EmailPin, Long> {
    Optional<EmailPin> findByUsuarioIdAndTipoAndCodigoHashAndUsadoFalseAndExpiraEmAfter(
            Long usuarioId, String tipo, String codigoHash, LocalDateTime agora);
    void deleteByUsuarioIdAndTipo(Long usuarioId, String tipo);
}
