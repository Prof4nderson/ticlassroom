package com.devopsclassroom.repository;

import com.devopsclassroom.entity.AvaliacaoOnline;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AvaliacaoOnlineRepository extends JpaRepository<AvaliacaoOnline, Long> {
    List<AvaliacaoOnline> findByAulaIdOrderByCriadaEmDesc(Long aulaId);
}
