package com.devopsclassroom.repository;

import com.devopsclassroom.entity.CorrecaoAluno;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CorrecaoAlunoRepository extends JpaRepository<CorrecaoAluno, Long> {
    List<CorrecaoAluno> findTop50ByAlunoIdAndAulaIdOrderByCriadoEmDesc(Long alunoId, Long aulaId);
}
