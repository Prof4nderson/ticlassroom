package com.devopsclassroom.repository;

import com.devopsclassroom.entity.UsuarioProgresso;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UsuarioProgressoRepository extends JpaRepository<UsuarioProgresso, Long> {
    Optional<UsuarioProgresso> findByUsuarioId(Long usuarioId);
}
