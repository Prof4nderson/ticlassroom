package com.devopsclassroom.repository;

import com.devopsclassroom.entity.ToastNotificacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ToastNotificacaoRepository extends JpaRepository<ToastNotificacao, Long> {
    List<ToastNotificacao> findByDestinatarioIdOrderByCriadoEmDesc(Long destinatarioId);
    List<ToastNotificacao> findAllByOrderByCriadoEmDesc();
}
