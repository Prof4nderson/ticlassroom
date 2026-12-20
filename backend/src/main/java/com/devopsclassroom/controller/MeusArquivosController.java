package com.devopsclassroom.controller;

import com.devopsclassroom.entity.ArquivoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.service.ArquivoUsuarioService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/meus-arquivos")
public class MeusArquivosController {
    private final ArquivoUsuarioService arquivos;

    public MeusArquivosController(ArquivoUsuarioService arquivos) {
        this.arquivos = arquivos;
    }

    @GetMapping
    public List<ArquivoResponse> listar(@AuthenticationPrincipal Usuario usuario) {
        return arquivos.listar(usuarioAutenticado(usuario)).stream().map(ArquivoResponse::de).toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ArquivoResponse enviar(@AuthenticationPrincipal Usuario usuario,
                                  @RequestParam("file") MultipartFile arquivo) {
        return ArquivoResponse.de(arquivos.armazenar(usuarioAutenticado(usuario), arquivo));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> baixar(@PathVariable Long id,
                                           @AuthenticationPrincipal Usuario usuario) {
        ArquivoUsuario arquivo = arquivos.obterDoUsuario(id, usuarioAutenticado(usuario));
        Path caminho = arquivos.caminhoParaDownload(arquivo);
        Resource resource = new FileSystemResource(caminho);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(arquivo.getNomeOriginal(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(arquivo.getTamanhoBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id, @AuthenticationPrincipal Usuario usuario) {
        arquivos.excluir(id, usuarioAutenticado(usuario));
    }

    private static Usuario usuarioAutenticado(Usuario usuario) {
        if (usuario == null || usuario.getId() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado.");
        }
        return usuario;
    }

    public record ArquivoResponse(Long id, String nomeOriginal, long tamanhoBytes, LocalDateTime criadoEm) {
        private static ArquivoResponse de(ArquivoUsuario arquivo) {
            return new ArquivoResponse(arquivo.getId(), arquivo.getNomeOriginal(),
                    arquivo.getTamanhoBytes(), arquivo.getCriadoEm());
        }
    }
}
