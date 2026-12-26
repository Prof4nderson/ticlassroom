package com.devopsclassroom.service;

import com.devopsclassroom.ai.CoderAssistant;
import dev.langchain4j.data.document.Document;
import dev.langchain4j.data.document.Metadata;
import dev.langchain4j.data.document.parser.apache.pdfbox.ApachePdfBoxDocumentParser;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.service.TokenStream;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.EmbeddingStoreIngestor;
import dev.langchain4j.data.segment.TextSegment;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import dev.langchain4j.store.embedding.filter.Filter;
import dev.langchain4j.store.embedding.filter.MetadataFilterBuilder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.InputStream;

@Service
public class AIAgentService {

    private static final Logger log = LoggerFactory.getLogger(AIAgentService.class);

    private final CoderAssistant coderAssistant;
    private final EmbeddingModel embeddingModel;
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final DocumentConversionService documentConversionService;
    private final ApachePdfBoxDocumentParser pdfParser = new ApachePdfBoxDocumentParser();

    public AIAgentService(CoderAssistant coderAssistant,
                          EmbeddingModel embeddingModel,
                          EmbeddingStore<TextSegment> embeddingStore,
                          DocumentConversionService documentConversionService) {
        this.coderAssistant = coderAssistant;
        this.embeddingModel = embeddingModel;
        this.embeddingStore = embeddingStore;
        this.documentConversionService = documentConversionService;
    }

    public String responder(String pergunta) {
        try {
            return coderAssistant.chatSync(pergunta);
        } catch (Exception e) {
            // Antes o erro era engolido: sem log não dava para saber se era
            // Ollama fora do ar, modelo ausente ou PGVector indisponível.
            log.warn("@Coder indisponível (Ollama/PGVector/modelo): {}", e.getMessage());
            return "Não foi possível consultar o @Coder agora. Verifique se o Ollama e o PGVector estão disponíveis.";
        }
    }

    public TokenStream responderStream(String pergunta) {
        return coderAssistant.chat(pergunta);
    }

    /**
     * Extrai o texto do PDF, divide em trechos e grava os embeddings no mesmo
     * PGVector usado pelo ContentRetriever do CoderAssistant.
     */
    public void indexarDocumento(MultipartFile arquivo, Long aulaId) {
        indexarDocumento(arquivo, aulaId, java.util.UUID.randomUUID().toString());
    }

    public void indexarDocumento(MultipartFile arquivo, Long aulaId, String documentoId) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new IllegalArgumentException("O arquivo enviado está vazio");
        }
        if (documentoId == null || documentoId.isBlank()) {
            throw new IllegalArgumentException("Identificador do documento é obrigatório.");
        }
        String nome = arquivo.getOriginalFilename() == null ? "documento.pdf" : arquivo.getOriginalFilename();
        if (!documentConversionService.suportaPdfOuConversao(nome)) {
            throw new IllegalArgumentException("Formato não suportado para o RAG. Envie PDF, Word, Excel, PowerPoint, OpenDocument, RTF, TXT, CSV ou HTML.");
        }

        Document documento;
        try {
            DocumentConversionService.DocumentoPdf pdf = documentConversionService.converterParaPdf(arquivo.getBytes(), nome);
            try (InputStream input = new java.io.ByteArrayInputStream(pdf.conteudo())) {
                Document extraido = pdfParser.parse(input);
                if (extraido.text() == null || extraido.text().isBlank()) {
                    throw new IllegalArgumentException("O documento não contém texto selecionável para indexar. Envie uma versão editável ou aplique OCR antes do upload.");
                }
                Metadata metadata = Metadata.from("file_name", nome)
                        .add("source", "chatroom")
                        .add("aula_id", aulaId == null ? "global" : aulaId.toString())
                        .add("document_id", documentoId);
                documento = Document.from(extraido.text(), metadata);
            }
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw e;
        } catch (IOException e) {
            throw new IllegalStateException("Não foi possível ler/converter o documento enviado.", e);
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível extrair texto do PDF gerado a partir do documento.", e);
        }

        EmbeddingStoreIngestor.builder()
                .embeddingModel(embeddingModel)
                .embeddingStore(embeddingStore)
                .build()
                .ingest(documento);
    }

    public void removerDocumento(String documentoId) {
        if (documentoId == null || documentoId.isBlank()) return;
        embeddingStore.removeAll(MetadataFilterBuilder.metadataKey("document_id").isEqualTo(documentoId));
    }

    public void removerDocumentoLegado(String nomeArquivo, String aulaKey) {
        if (nomeArquivo == null || nomeArquivo.isBlank() || aulaKey == null || aulaKey.isBlank()) return;
        Filter filtro = MetadataFilterBuilder.metadataKey("file_name").isEqualTo(nomeArquivo)
                .and(MetadataFilterBuilder.metadataKey("aula_id").isEqualTo(aulaKey))
                .and(MetadataFilterBuilder.metadataKey("source").isEqualTo("chatroom"));
        embeddingStore.removeAll(filtro);
    }
}
