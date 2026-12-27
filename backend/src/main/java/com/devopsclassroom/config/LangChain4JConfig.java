package com.devopsclassroom.config;

import com.devopsclassroom.ai.CoderAssistant;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.ollama.OllamaChatModel;
import dev.langchain4j.model.ollama.OllamaEmbeddingModel;
import dev.langchain4j.model.ollama.OllamaStreamingChatModel;
import dev.langchain4j.rag.content.retriever.ContentRetriever;
import dev.langchain4j.rag.content.retriever.EmbeddingStoreContentRetriever;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.pgvector.PgVectorEmbeddingStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;

@Configuration
public class LangChain4JConfig {

    @Value("${langchain4j.ollama.base-url:http://localhost:11434}")
    private String baseUrl;

    // Mesmo padrão do application.yml/compose (OLLAMA_MODEL). Antes caía em
    // llama3.2 aqui e phi3:latest no YAML, e o @Coder podia falhar por modelo ausente.
    @Value("${langchain4j.ollama.model-name:phi3:latest}")
    private String modelName;

    @Value("${langchain4j.ollama.timeout:PT300S}")
    private Duration modelTimeout;

    @Value("${langchain4j.ollama.num-ctx:1280}")
    private Integer numCtx;

    @Value("${langchain4j.ollama.max-tokens:140}")
    private Integer maxTokens;

    @Value("${langchain4j.ollama.temperature:0.3}")
    private Double temperature;

    @Value("${rag.max-results:3}")
    private Integer ragMaxResults;

    @Value("${pgvector.host:localhost}")
    private String pgVectorHost;

    @Value("${pgvector.port:5432}")
    private Integer pgVectorPort;

    // Sem fallback de senha no código: usa SPRING_DATASOURCE_* do ambiente.
    // O default vazio mantém o boot quando o datasource não está configurado
    // (o PGVector então falha de forma explícita, sem senha conhecida vazada).
    @Value("${spring.datasource.username:${SPRING_DATASOURCE_USERNAME:postgres}}")
    private String dbUser;

    @Value("${spring.datasource.password:${SPRING_DATASOURCE_PASSWORD:}}")
    private String dbPassword;

    @Bean
    public OllamaChatModel ollamaChatModel() {
        return OllamaChatModel.builder()
                .baseUrl(baseUrl)
                .modelName(modelName)
                .timeout(modelTimeout)
                .numCtx(numCtx)
                .numPredict(maxTokens)
                .temperature(temperature)
                .maxRetries(0)
                .build();
    }

    @Bean
    public OllamaStreamingChatModel ollamaStreamingChatModel() {
        return OllamaStreamingChatModel.builder()
                .baseUrl(baseUrl)
                .modelName(modelName)
                .timeout(modelTimeout)
                .numCtx(numCtx)
                .numPredict(maxTokens)
                .temperature(temperature)
                .build();
    }

    @Bean
    public OllamaEmbeddingModel ollamaEmbeddingModel() {
        return OllamaEmbeddingModel.builder()
                .baseUrl(baseUrl)
                .modelName("nomic-embed-text")
                .timeout(modelTimeout)
                .build();
    }

    @Bean
    public EmbeddingStore<TextSegment> embeddingStore() {
        return PgVectorEmbeddingStore.builder()
                .host(pgVectorHost)
                .port(pgVectorPort)
                .database("devops_classroom")
                .user(dbUser)
                .password(dbPassword)
                .table("vector_store")
                .dimension(768)
                .build();
    }

    @Bean
    public ContentRetriever contentRetriever(EmbeddingStore<TextSegment> embeddingStore, OllamaEmbeddingModel embeddingModel) {
        return EmbeddingStoreContentRetriever.builder()
                .embeddingStore(embeddingStore)
                .embeddingModel(embeddingModel)
                .maxResults(Math.max(1, Math.min(ragMaxResults, 5)))
                .minScore(0.6)
                .build();
    }

    @Bean
    public CoderAssistant coderAssistant(OllamaChatModel chatModel, ContentRetriever contentRetriever) {
        return dev.langchain4j.service.AiServices.builder(CoderAssistant.class)
                .chatLanguageModel(chatModel)
                .contentRetriever(contentRetriever)
                .build();
    }
}
