package com.devopsclassroom.repository;

import com.devopsclassroom.entity.EntregaTrabalho;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EntregaTrabalhoRepository extends JpaRepository<EntregaTrabalho, Long> {
    List<EntregaTrabalho> findByTrabalhoId(Long trabalhoId);
    List<EntregaTrabalho> findByTrabalhoIdIn(Collection<Long> trabalhoIds);
    List<EntregaTrabalho> findByAlunoId(Long alunoId);
    Optional<EntregaTrabalho> findFirstByTrabalhoIdAndAlunoIdOrderByEnviadoEmDesc(Long trabalhoId, Long alunoId);
}
