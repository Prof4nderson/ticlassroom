package com.devopsclassroom.repository;

import com.devopsclassroom.entity.BlogArtigo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BlogArtigoRepository extends JpaRepository<BlogArtigo, Long> {
    List<BlogArtigo> findAllByPublicadoTrueOrderByCriadoEmAsc();
    List<BlogArtigo> findAllByOrderByCriadoEmAsc();
    Optional<BlogArtigo> findByCodigo(String codigo);
    boolean existsByCodigo(String codigo);
}
