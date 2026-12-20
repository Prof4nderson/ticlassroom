package com.devopsclassroom.repository;

import com.devopsclassroom.entity.TentativaAvaliacaoOnline;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TentativaAvaliacaoOnlineRepository extends JpaRepository<TentativaAvaliacaoOnline, Long> {
    Optional<TentativaAvaliacaoOnline> findByAvaliacaoOnlineIdAndAlunoId(Long avaliacaoId, Long alunoId);
    List<TentativaAvaliacaoOnline> findByAvaliacaoOnlineIdOrderByIniciadaEmAsc(Long avaliacaoId);
}
