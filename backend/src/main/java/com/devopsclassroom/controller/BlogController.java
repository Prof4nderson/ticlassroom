package com.devopsclassroom.controller;

import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.BlogArtigoRepository;
import com.devopsclassroom.repository.BlogPostagemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/blog")
public class BlogController {
    private final BlogArtigoRepository artigos;
    private final BlogPostagemRepository postagens;

    public BlogController(BlogArtigoRepository artigos, BlogPostagemRepository postagens) {
        this.artigos = artigos;
        this.postagens = postagens;
    }

    private Usuario autenticado(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Usuario usuario)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado");
        }
        return usuario;
    }

    private Usuario gestor(Authentication auth) {
        Usuario usuario = autenticado(auth);
        if (usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente PROFESSOR ou ADMIN pode gerenciar o blog");
        }
        return usuario;
    }

    private String texto(Map<String, Object> body, String campo, boolean obrigatorio) {
        Object valor = body.get(campo);
        String resultado = valor == null ? "" : valor.toString().trim();
        if (obrigatorio && resultado.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe " + campo);
        }
        return resultado;
    }

    private List<String> tags(Object valor) {
        if (valor instanceof Collection<?> colecao) {
            return colecao.stream().map(Object::toString).map(String::trim).filter(s -> !s.isBlank()).distinct().limit(30).toList();
        }
        if (valor == null) return List.of();
        return Arrays.stream(valor.toString().split(",")).map(String::trim).filter(s -> !s.isBlank()).distinct().limit(30).toList();
    }

    private Map<String, Object> artigoMap(BlogArtigo a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getCodigo());
        m.put("databaseId", a.getId());
        m.put("titulo", a.getTitulo());
        m.put("resumo", a.getResumo());
        m.put("categoria", a.getCategoria());
        m.put("nivel", a.getNivel());
        m.put("autor", a.getAutor() != null ? a.getAutor().getNome() : "Equipe TI Classroom");
        m.put("leitura", a.getLeitura());
        m.put("tags", a.getTags());
        m.put("conteudo", a.getConteudo());
        m.put("link", a.getLink());
        m.put("publicado", a.isPublicado());
        m.put("criadoEm", a.getCriadoEm());
        m.put("atualizadoEm", a.getAtualizadoEm());
        return m;
    }

    private Map<String, Object> postagemMap(BlogPostagem p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("titulo", p.getTitulo());
        m.put("texto", p.getTexto());
        m.put("conteudo", p.getTexto());
        m.put("categoria", p.getCategoria());
        m.put("autor", p.getAutor() != null ? p.getAutor().getNome() : "");
        m.put("publicada", p.isPublicada());
        m.put("criadaEm", p.getCriadaEm());
        m.put("atualizadaEm", p.getAtualizadaEm());
        return m;
    }

    @GetMapping("/artigos")
    public List<Map<String, Object>> listarArtigos(@RequestParam(defaultValue = "false") boolean todos, Authentication auth) {
        Usuario usuario = autenticado(auth);
        if (todos && usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso de gestão não permitido");
        }
        return (todos ? artigos.findAllByOrderByCriadoEmAsc() : artigos.findAllByPublicadoTrueOrderByCriadoEmAsc())
                .stream().map(this::artigoMap).toList();
    }

    @PostMapping("/artigos")
    public Map<String, Object> criarArtigo(@RequestBody Map<String, Object> body, Authentication auth) {
        Usuario autor = gestor(auth);
        BlogArtigo artigo = new BlogArtigo();
        artigo.setCodigo(codigo(body));
        aplicar(artigo, body);
        artigo.setAutor(autor);
        return artigoMap(artigos.save(artigo));
    }

    @PutMapping("/artigos/{id}")
    public Map<String, Object> atualizarArtigo(@PathVariable String id, @RequestBody Map<String, Object> body, Authentication auth) {
        gestor(auth);
        BlogArtigo artigo = artigos.findByCodigo(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Artigo não encontrado"));
        aplicar(artigo, body);
        return artigoMap(artigos.save(artigo));
    }

    @DeleteMapping("/artigos/{id}")
    public ResponseEntity<Void> removerArtigo(@PathVariable String id, Authentication auth) {
        gestor(auth);
        BlogArtigo artigo = artigos.findByCodigo(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Artigo não encontrado"));
        artigo.setPublicado(false);
        artigos.save(artigo);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/postagens")
    public List<Map<String, Object>> listarPostagens(@RequestParam(defaultValue = "false") boolean todos, Authentication auth) {
        Usuario usuario = autenticado(auth);
        if (todos && usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso de gestão não permitido");
        }
        return (todos ? postagens.findAllByOrderByCriadaEmDesc() : postagens.findAllByPublicadaTrueOrderByCriadaEmDesc())
                .stream().map(this::postagemMap).toList();
    }

    @PostMapping("/postagens")
    public Map<String, Object> criarPostagem(@RequestBody Map<String, Object> body, Authentication auth) {
        BlogPostagem postagem = new BlogPostagem();
        postagem.setAutor(gestor(auth));
        aplicar(postagem, body);
        return postagemMap(postagens.save(postagem));
    }

    @PutMapping("/postagens/{id}")
    public Map<String, Object> atualizarPostagem(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication auth) {
        gestor(auth);
        BlogPostagem postagem = postagens.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Postagem não encontrada"));
        aplicar(postagem, body);
        return postagemMap(postagens.save(postagem));
    }

    @DeleteMapping("/postagens/{id}")
    public ResponseEntity<Void> removerPostagem(@PathVariable Long id, Authentication auth) {
        gestor(auth);
        BlogPostagem postagem = postagens.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Postagem não encontrada"));
        postagem.setPublicada(false);
        postagens.save(postagem);
        return ResponseEntity.noContent().build();
    }

    private String codigo(Map<String, Object> body) {
        String informado = body.get("id") == null ? "" : body.get("id").toString().trim();
        if (!informado.isBlank() && !artigos.existsByCodigo(informado)) return informado;
        String titulo = texto(body, "titulo", true).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return titulo + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private void aplicar(BlogArtigo a, Map<String, Object> b) {
        a.setTitulo(texto(b, "titulo", true));
        a.setResumo(texto(b, "resumo", true));
        a.setCategoria(texto(b, "categoria", true));
        a.setNivel(texto(b, "nivel", false));
        a.setLeitura(texto(b, "leitura", false));
        a.setConteudo(texto(b, "conteudo", true));
        a.setLink(texto(b, "link", false));
        a.setTags(tags(b.get("tags")));
        if (b.containsKey("publicado")) a.setPublicado(Boolean.parseBoolean(String.valueOf(b.get("publicado"))));
    }

    private void aplicar(BlogPostagem p, Map<String, Object> b) {
        p.setTitulo(texto(b, "titulo", true));
        String texto = b.containsKey("texto") ? texto(b, "texto", true) : texto(b, "conteudo", true);
        p.setTexto(texto);
        p.setCategoria(texto(b, "categoria", false));
        if (b.containsKey("publicada")) p.setPublicada(Boolean.parseBoolean(String.valueOf(b.get("publicada"))));
    }
}
