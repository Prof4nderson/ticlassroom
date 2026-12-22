package com.devopsclassroom.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "blog_artigos", indexes = {
        @Index(name = "idx_blog_artigo_categoria", columnList = "categoria"),
        @Index(name = "idx_blog_artigo_publicado", columnList = "publicado")
})
public class BlogArtigo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String codigo;

    @Column(nullable = false, length = 220)
    private String titulo;

    @Column(nullable = false, length = 1000)
    private String resumo;

    @Column(nullable = false, length = 80)
    private String categoria;

    @Column(length = 40)
    private String nivel;

    @Column(length = 40)
    private String leitura;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String conteudo;

    @Column(length = 500)
    private String link;

    @ElementCollection
    @CollectionTable(name = "blog_artigo_tags", joinColumns = @JoinColumn(name = "artigo_id"))
    @Column(name = "tag", length = 80)
    private List<String> tags = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "autor_id")
    private Usuario autor;

    @Column(nullable = false)
    private boolean publicado = true;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    @PrePersist
    void onCreate() { criadoEm = LocalDateTime.now(); atualizadoEm = LocalDateTime.now(); }
    @PreUpdate
    void onUpdate() { atualizadoEm = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getResumo() { return resumo; }
    public void setResumo(String resumo) { this.resumo = resumo; }
    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }
    public String getNivel() { return nivel; }
    public void setNivel(String nivel) { this.nivel = nivel; }
    public String getLeitura() { return leitura; }
    public void setLeitura(String leitura) { this.leitura = leitura; }
    public String getConteudo() { return conteudo; }
    public void setConteudo(String conteudo) { this.conteudo = conteudo; }
    public String getLink() { return link; }
    public void setLink(String link) { this.link = link; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags == null ? new ArrayList<>() : new ArrayList<>(tags); }
    public Usuario getAutor() { return autor; }
    public void setAutor(Usuario autor) { this.autor = autor; }
    public boolean isPublicado() { return publicado; }
    public void setPublicado(boolean publicado) { this.publicado = publicado; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public LocalDateTime getAtualizadoEm() { return atualizadoEm; }
}
