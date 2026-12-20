package com.devopsclassroom.service;

import com.devopsclassroom.dto.DocumentoRagResponse;
import com.devopsclassroom.entity.DocumentoRag;
import com.devopsclassroom.repository.DocumentoRagRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@Service
public class DocumentoRagService {

    private static final Logger log = LoggerFactory.getLogger(DocumentoRagService.class);
    private static final String SQL_VETORES = "SELECT COALESCE(metadata->>'document_id', '') AS document_id, "
            + "metadata->>'file_name' AS file_name, "
            + "COALESCE(NULLIF(metadata->>'aula_id', ''), 'global') AS aula_key, "
            + "COUNT(*) AS chunk_count FROM vector_store "
            + "WHERE metadata->>'file_name' IS NOT NULL";

    private final DocumentoRagRepository repository;
    private final AIAgentService aiAgentService;
    private final JdbcTemplate jdbcTemplate;

    public DocumentoRagService(DocumentoRagRepository repository,
                               AIAgentService aiAgentService,
                               JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.aiAgentService = aiAgentService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public List<DocumentoRagResponse> listar(Long aulaId, String consulta) {
        Map<String, DocumentoRag> cadastrados = new HashMap<>();
        repository.findAll().forEach(documento -> cadastrados.put(documento.getId(), documento));

        Map<String, DocumentoRagResponse> resultado = new HashMap<>();
        try {
            String sql = SQL_VETORES;
            Object[] parametros = new Object[0];
            if (aulaId != null) {
                sql += " AND (COALESCE(NULLIF(metadata->>'aula_id', ''), 'global') = 'global' "
                        + "OR metadata->>'aula_id' = ?)";
                parametros = new Object[]{aulaId.toString()};
            }
            sql += " GROUP BY document_id, file_name, aula_key ORDER BY file_name";
            List<VectorGroup> grupos = jdbcTemplate.query(sql, this::mapearGrupo, parametros);
            for (VectorGroup grupo : grupos) {
                DocumentoRag documento = cadastrados.get(grupo.documentId());
                if (documento != null) {
                    resultado.put(documento.getId(), resposta(documento, grupo.chunkCount(), false));
                } else if (grupo.documentId().isBlank()) {
                    String idLegado = idLegado(grupo.fileName(), grupo.aulaKey());
                    resultado.put(idLegado, new DocumentoRagResponse(
                            idLegado, grupo.fileName(), aulaId(grupo.aulaKey()), grupo.chunkCount(), null, true));
                } else {
                    // Vetores cujo registro foi perdido continuam visíveis e removíveis pelo ID persistido.
                    String idOrfao = "orphan:" + grupo.documentId();
                    resultado.put(idOrfao, new DocumentoRagResponse(
                            idOrfao, grupo.fileName(), aulaId(grupo.aulaKey()), grupo.chunkCount(), null, true));
                }
            }
        } catch (DataAccessException e) {
            // A listagem dos documentos cadastrados continua disponível se uma instalação
            // antiga ainda não tiver criado a tabela vetorial ou não permitir a consulta SQL.
            log.warn("Não foi possível consultar os metadados do PGVector para completar o catálogo RAG: {}", e.getMessage());
        }

        for (DocumentoRag documento : cadastrados.values()) {
            if (aulaId != null && documento.getAulaId() != null && !aulaId.equals(documento.getAulaId())) continue;
            resultado.putIfAbsent(documento.getId(), resposta(documento, contarChunks(documento.getId()), false));
        }

        String filtro = consulta == null ? "" : consulta.trim().toLowerCase();
        return resultado.values().stream()
                .filter(item -> filtro.isEmpty() || item.fileName().toLowerCase().contains(filtro))
                .sorted(Comparator.comparing(DocumentoRagResponse::fileName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentoRagResponse buscar(String id) {
        DocumentoRag documento = repository.findById(id).orElse(null);
        if (documento != null) return resposta(documento, contarChunks(documento.getId()), false);
        return listar(null, null).stream().filter(item -> item.id().equals(id)).findFirst().orElse(null);
    }

    @Transactional
    public DocumentoRagResponse criar(MultipartFile arquivo, Long aulaId, Long enviadoPor) {
        validarArquivo(arquivo);
        String id = UUID.randomUUID().toString();
        try {
            aiAgentService.indexarDocumento(arquivo, aulaId, id);
            DocumentoRag documento = novoDocumento(id, nomeArquivo(arquivo), aulaId, enviadoPor);
            repository.save(documento);
            return resposta(documento, contarChunks(id), false);
        } catch (RuntimeException e) {
            removerVetoresSemMascarar(id, e);
            throw e;
        }
    }

    @Transactional
    public DocumentoRagResponse substituir(String id, MultipartFile arquivo, Long enviadoPor) {
        validarArquivo(arquivo);
        DocumentoRag antigo = repository.findById(id).orElse(null);
        LegacyKey legado = antigo == null && id.startsWith("legacy:") ? decodificarLegado(id) : null;
        String idOrfao = antigo == null && legado == null && id.startsWith("orphan:") ? id.substring("orphan:".length()) : null;
        if (antigo == null && legado == null && (idOrfao == null || idOrfao.isBlank())) {
            throw new DocumentoRagNaoEncontradoException();
        }

        Long aulaId = antigo != null ? antigo.getAulaId() : legado != null ? aulaId(legado.aulaKey())
                : aulaDoOrfao(idOrfao);
        String novoId = UUID.randomUUID().toString();
        try {
            aiAgentService.indexarDocumento(arquivo, aulaId, novoId);
            DocumentoRag novo = novoDocumento(novoId, nomeArquivo(arquivo), aulaId, enviadoPor);
            repository.save(novo);

            if (antigo != null) {
                aiAgentService.removerDocumento(antigo.getId());
                repository.delete(antigo);
            } else if (legado != null) {
                aiAgentService.removerDocumentoLegado(legado.fileName(), legado.aulaKey());
            } else {
                aiAgentService.removerDocumento(idOrfao);
            }
            return resposta(novo, contarChunks(novoId), false);
        } catch (RuntimeException e) {
            removerVetoresSemMascarar(novoId, e);
            throw e;
        }
    }

    @Transactional
    public void excluir(String id) {
        DocumentoRag documento = repository.findById(id).orElse(null);
        if (documento != null) {
            aiAgentService.removerDocumento(documento.getId());
            repository.delete(documento);
            return;
        }
        if (id.startsWith("legacy:")) {
            LegacyKey legado = decodificarLegado(id);
            aiAgentService.removerDocumentoLegado(legado.fileName(), legado.aulaKey());
            return;
        }
        if (id.startsWith("orphan:")) {
            String vectorId = id.substring("orphan:".length());
            if (!vectorId.isBlank()) {
                aiAgentService.removerDocumento(vectorId);
                return;
            }
        }
        throw new DocumentoRagNaoEncontradoException();
    }

    private VectorGroup mapearGrupo(ResultSet rs, int rowNum) throws SQLException {
        return new VectorGroup(
                Objects.toString(rs.getString("document_id"), ""),
                Objects.toString(rs.getString("file_name"), "documento"),
                Objects.toString(rs.getString("aula_key"), "global"),
                rs.getLong("chunk_count"));
    }

    private DocumentoRag novoDocumento(String id, String nomeArquivo, Long aulaId, Long enviadoPor) {
        DocumentoRag documento = new DocumentoRag();
        documento.setId(id);
        documento.setNomeArquivo(nomeArquivo);
        documento.setAulaId(aulaId);
        documento.setEnviadoPor(enviadoPor);
        documento.setCriadoEm(LocalDateTime.now());
        documento.setAtualizadoEm(LocalDateTime.now());
        return documento;
    }

    private DocumentoRagResponse resposta(DocumentoRag documento, long chunks, boolean legado) {
        return new DocumentoRagResponse(documento.getId(), documento.getNomeArquivo(), documento.getAulaId(),
                chunks, documento.getAtualizadoEm() == null ? null : documento.getAtualizadoEm().toString(), legado);
    }

    private long contarChunks(String id) {
        try {
            Long total = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM vector_store WHERE metadata->>'document_id' = ?", Long.class, id);
            return total == null ? 0 : total;
        } catch (DataAccessException e) {
            return 0;
        }
    }

    private void validarArquivo(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) throw new IllegalArgumentException("Selecione um documento não vazio.");
    }

    private String nomeArquivo(MultipartFile arquivo) {
        String nome = arquivo.getOriginalFilename();
        if (nome == null || nome.isBlank()) return "documento";
        String base = nome.replace('\\', '/');
        int separador = base.lastIndexOf('/');
        if (separador >= 0) base = base.substring(separador + 1);
        return base.length() > 255 ? base.substring(base.length() - 255) : base;
    }

    private Long aulaDoOrfao(String documentId) {
        try {
            String chave = jdbcTemplate.queryForObject(
                    "SELECT metadata->>'aula_id' FROM vector_store WHERE metadata->>'document_id' = ? LIMIT 1",
                    String.class, documentId);
            return aulaId(chave);
        } catch (DataAccessException e) {
            return null;
        }
    }

    private void removerVetoresSemMascarar(String id, RuntimeException original) {
        try {
            aiAgentService.removerDocumento(id);
        } catch (RuntimeException limpeza) {
            original.addSuppressed(limpeza);
        }
    }

    private String idLegado(String fileName, String aulaKey) {
        return "legacy:" + codificar(fileName) + ":" + codificar(aulaKey);
    }

    private LegacyKey decodificarLegado(String id) {
        String[] partes = id.split(":", 3);
        if (partes.length != 3) throw new DocumentoRagNaoEncontradoException();
        try {
            return new LegacyKey(decodificar(partes[1]), decodificar(partes[2]));
        } catch (IllegalArgumentException e) {
            throw new DocumentoRagNaoEncontradoException();
        }
    }

    private String codificar(String valor) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(valor.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String decodificar(String valor) {
        return new String(Base64.getUrlDecoder().decode(valor), java.nio.charset.StandardCharsets.UTF_8);
    }

    private Long aulaId(String chave) {
        if (chave == null || chave.isBlank() || "global".equalsIgnoreCase(chave)) return null;
        try {
            return Long.valueOf(chave);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private record VectorGroup(String documentId, String fileName, String aulaKey, long chunkCount) {}
    private record LegacyKey(String fileName, String aulaKey) {}

    public static class DocumentoRagNaoEncontradoException extends RuntimeException {
        public DocumentoRagNaoEncontradoException() {
            super("Documento RAG não encontrado.");
        }
    }
}
