package com.devopsclassroom.repository;

import com.devopsclassroom.entity.ArquivoUsuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArquivoUsuarioRepository extends JpaRepository<ArquivoUsuario, Long> {
    List<ArquivoUsuario> findAllByUsuario_IdOrderByCriadoEmDesc(Long usuarioId);
    Optional<ArquivoUsuario> findByIdAndUsuario_Id(Long id, Long usuarioId);
}
