package com.devopsclassroom.config;

import com.devopsclassroom.entity.BlogArtigo;
import com.devopsclassroom.repository.BlogArtigoRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.ArrayList;

@Component
public class BlogDataInitializer {
    private static final Logger log = LoggerFactory.getLogger(BlogDataInitializer.class);
    private final BlogArtigoRepository artigos;
    private final ObjectMapper mapper;

    public BlogDataInitializer(BlogArtigoRepository artigos, ObjectMapper mapper) {
        this.artigos = artigos;
        this.mapper = mapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void importarCatalogoInicial() {
        int inseridos = 0;
        try (InputStream input = new ClassPathResource("artigos.json").getInputStream()) {
            JsonNode raiz = mapper.readTree(input);
            for (JsonNode item : raiz) {
                String codigo = texto(item, "id");
                if (codigo.isBlank() || artigos.existsByCodigo(codigo)) continue;
                BlogArtigo artigo = new BlogArtigo();
                artigo.setCodigo(codigo);
                artigo.setTitulo(texto(item, "titulo"));
                artigo.setResumo(texto(item, "resumo"));
                artigo.setCategoria(texto(item, "categoria"));
                artigo.setNivel(texto(item, "nivel"));
                artigo.setLeitura(texto(item, "leitura"));
                artigo.setConteudo(texto(item, "conteudo"));
                artigo.setLink(texto(item, "link"));
                ArrayList<String> tags = new ArrayList<>();
                item.path("tags").forEach(tag -> tags.add(tag.asText()));
                artigo.setTags(tags);
                artigo.setPublicado(true);
                artigos.save(artigo);
                inseridos++;
            }
            log.info("Seed do blog concluído: {} artigo(s) novo(s) persistido(s)", inseridos);
        } catch (Exception ex) {
            log.error("Não foi possível importar o catálogo inicial do blog", ex);
        }
    }

    private String texto(JsonNode node, String campo) {
        return node.path(campo).isMissingNode() || node.path(campo).isNull() ? "" : node.path(campo).asText().trim();
    }
}
