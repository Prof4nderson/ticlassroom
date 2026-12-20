package com.devopsclassroom.repository;

import com.devopsclassroom.entity.CicloLetivo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CicloLetivoRepository extends JpaRepository<CicloLetivo, Long> {
    List<CicloLetivo> findByTurmaIdOrderByDataInicioDesc(Long turmaId);
    List<CicloLetivo> findByTurmaIdAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            Long turmaId, LocalDate data, LocalDate data2);
    Optional<CicloLetivo> findFirstByTurmaIdAndFechadoFalseOrderByDataInicioDesc(Long turmaId);
    boolean existsByTurmaIdAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            Long turmaId, LocalDate dataFim, LocalDate dataInicio);
}
