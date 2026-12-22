package com.devopsclassroom.repository;

import com.devopsclassroom.entity.BlogPostagem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BlogPostagemRepository extends JpaRepository<BlogPostagem, Long> {
    List<BlogPostagem> findAllByPublicadaTrueOrderByCriadaEmDesc();
    List<BlogPostagem> findAllByOrderByCriadaEmDesc();
}
