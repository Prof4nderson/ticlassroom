package com.devopsclassroom.service;

import dev.langchain4j.data.document.parser.apache.pdfbox.ApachePdfBoxDocumentParser;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.store.embedding.EmbeddingMatch;
import dev.langchain4j.store.embedding.EmbeddingSearchRequest;
import dev.langchain4j.store.embedding.EmbeddingStore;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class CorrecaoService {

    private static final double SCORE_MINIMO = 0.65;
    private static final int MAX_TEXTO_RESPOSTA = 18_000;
    private static final int MAX_TEXTO_EXERCICIO = 16_000;
    private static final String SEM_BASE = "Não encontrei no RAG um documento do exercício com evidências suficientes para corrigir esta resposta. Não vou inventar uma correção. Peça ao professor para indexar o enunciado ou os critérios de avaliação e tente novamente.";

    private static final Set<String> EXTENSOES_TEXTO = Set.of(
            "txt", "md", "markdown", "java", "py", "sh", "bash", "yml", "yaml", "json",
            "xml", "tf", "hcl", "dockerfile", "js", "jsx", "ts", "tsx", "sql", "properties", "csv"
    );

    private final EmbeddingModel embeddingModel;
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final GroqAgentService groqAgentService;
    private final DocumentConversionService documentConversionService;
    private final ApachePdfBoxDocumentParser pdfParser = new ApachePdfBoxDocumentParser();

    public CorrecaoService(EmbeddingModel embeddingModel,
                           EmbeddingStore<TextSegment> embeddingStore,
                           GroqAgentService groqAgentService,
                           DocumentConversionService documentConversionService) {
        this.embeddingModel = embeddingModel;
        this.embeddingStore = embeddingStore;
        this.groqAgentService = groqAgentService;
        this.documentConversionService = documentConversionService;
    }

    public String corrigir(byte[] arquivo, String nomeArquivo, String mimeType,
                           Long aulaId, String tituloAula, String descricaoAula) {
        if (arquivo == null || arquivo.length == 0) {
            return "Não foi possível corrigir: o arquivo enviado está vazio.";
        }
        if (arquivo.length > 10 * 1024 * 1024) {
            return "Não foi possível corrigir: arquivos para correção automática devem ter até 10 MB.";
        }

        String respostaAluno;
        try {
            respostaAluno = extrairTexto(arquivo, nomeArquivo, mimeType);
        } catch (IllegalArgumentException e) {
            return "Não foi possível corrigir: " + e.getMessage();
        } catch (Exception e) {
            return "Não foi possível converter ou ler este arquivo. Tente novamente com PDF, Word, Excel, PowerPoint, OpenDocument ou texto/código.";
        }
        if (respostaAluno.isBlank()) {
            return "Não foi possível extrair texto legível do arquivo. Para documentos digitalizados como imagem, envie uma versão com texto selecionável.";
        }
        if (respostaAluno.length() > MAX_TEXTO_RESPOSTA) {
            respostaAluno = respostaAluno.substring(0, MAX_TEXTO_RESPOSTA);
        }

        String consulta = montarConsulta(tituloAula, descricaoAula, nomeArquivo, respostaAluno);
        List<EmbeddingMatch<TextSegment>> evidencias = buscarEvidencias(consulta, aulaId);
        if (evidencias.isEmpty()) {
            return SEM_BASE;
        }

        String contexto = formatarEvidencias(evidencias);
        return groqAgentService.corrigirArquivoComRag(nomeArquivo, tituloAula, descricaoAula, contexto, respostaAluno);
    }

    private String extrairTexto(byte[] bytes, String nomeArquivo, String mimeType) throws Exception {
        String nome = nomeArquivo == null ? "" : nomeArquivo.toLowerCase(Locale.ROOT);
        String extensao = nome.contains(".") ? nome.substring(nome.lastIndexOf('.') + 1) : "";
        if ("zip".equals(extensao)) return extrairFontesDoZip(bytes);
        if ("pdf".equals(extensao) || "application/pdf".equalsIgnoreCase(mimeType)) {
            try (InputStream input = new ByteArrayInputStream(bytes)) {
                return pdfParser.parse(input).text();
            }
        }
        if (EXTENSOES_TEXTO.contains(extensao) || (mimeType != null && mimeType.toLowerCase(Locale.ROOT).startsWith("text/"))) {
            return new String(bytes, StandardCharsets.UTF_8);
        }
        if (documentConversionService.suportaPdfOuConversao(nomeArquivo)) {
            DocumentConversionService.DocumentoPdf pdf = documentConversionService.converterParaPdf(bytes, nomeArquivo);
            try (InputStream input = new ByteArrayInputStream(pdf.conteudo())) {
                return pdfParser.parse(input).text();
            }
        }
        return "";
    }

    /** Lê apenas fontes textuais em memória; nunca descompacta caminhos nem executa conteúdo do ZIP. */
    private String extrairFontesDoZip(byte[] bytes) throws Exception {
        final long limiteExpandido = 8L * 1024 * 1024;
        final int limiteEntradas = 80;
        final int limiteArquivo = 512 * 1024;
        StringBuilder texto = new StringBuilder();
        long totalExpandido = 0;
        int entradas = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes), StandardCharsets.UTF_8)) {
            ZipEntry entrada;
            while ((entrada = zip.getNextEntry()) != null) {
                if (++entradas > limiteEntradas) throw new IllegalArgumentException("O ZIP contém arquivos demais para uma correção segura (limite: 80).");
                if (entrada.isDirectory() || !extensaoDeTexto(entrada.getName())) continue;

                ByteArrayOutputStream conteudo = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int lidos;
                while ((lidos = zip.read(buffer)) != -1) {
                    totalExpandido += lidos;
                    if (totalExpandido > limiteExpandido || conteudo.size() + lidos > limiteArquivo) {
                        throw new IllegalArgumentException("O conteúdo expandido do ZIP excede o limite seguro para correção.");
                    }
                    conteudo.write(buffer, 0, lidos);
                }

                String fonte = conteudo.toString(StandardCharsets.UTF_8);
                if (!fonte.isBlank()) {
                    String caminhoSeguro = entrada.getName().replace('\\', '/');
                    String nome = caminhoSeguro.substring(caminhoSeguro.lastIndexOf('/') + 1);
                    texto.append("\n--- Arquivo do ZIP: ").append(nome).append(" ---\n").append(fonte).append('\n');
                    if (texto.length() >= MAX_TEXTO_RESPOSTA) break;
                }
            }
        }
        if (texto.length() > MAX_TEXTO_RESPOSTA) return texto.substring(0, MAX_TEXTO_RESPOSTA);
        return texto.toString();
    }

    private boolean extensaoDeTexto(String caminho) {
        String nome = caminho == null ? "" : caminho.toLowerCase(Locale.ROOT);
        int ponto = nome.lastIndexOf('.');
        if (ponto < 0 || ponto == nome.length() - 1) return false;
        return EXTENSOES_TEXTO.contains(nome.substring(ponto + 1)) || Set.of(
                "c", "h", "cc", "cpp", "hpp", "cs", "go", "rs", "rb", "php", "kt", "kts", "swift", "r", "scala"
        ).contains(nome.substring(ponto + 1));
    }

    private String montarConsulta(String titulo, String descricao, String nomeArquivo, String resposta) {
        String base = "Exercício, enunciado, critérios de avaliação e gabarito da aula "
                + textoLimitado(titulo, 500) + ". " + textoLimitado(descricao, 1200)
                + ". Documento enviado pelo aluno: " + textoLimitado(nomeArquivo, 200) + ". Resposta do aluno: ";
        return base + resposta.substring(0, Math.min(resposta.length(), MAX_TEXTO_EXERCICIO));
    }

    private List<EmbeddingMatch<TextSegment>> buscarEvidencias(String consulta, Long aulaId) {
        var embedding = embeddingModel.embed(consulta).content();
        var request = EmbeddingSearchRequest.builder()
                .queryEmbedding(embedding)
                .maxResults(10)
                .minScore(SCORE_MINIMO)
                .build();
        List<EmbeddingMatch<TextSegment>> resultados = embeddingStore.search(request).matches();
        List<EmbeddingMatch<TextSegment>> validos = new ArrayList<>();
        for (EmbeddingMatch<TextSegment> resultado : resultados) {
            TextSegment segmento = resultado.embedded();
            if (segmento == null || segmento.text() == null || segmento.text().isBlank()) continue;
            String aulaDocumento = segmento.metadata().getString("aula_id");
            if (aulaDocumento != null && !aulaDocumento.isBlank()
                    && !"global".equalsIgnoreCase(aulaDocumento)
                    && !String.valueOf(aulaId).equals(aulaDocumento)) {
                continue;
            }
            validos.add(resultado);
        }
        return validos;
    }

    private String formatarEvidencias(List<EmbeddingMatch<TextSegment>> evidencias) {
        StringBuilder contexto = new StringBuilder();
        int indice = 1;
        for (EmbeddingMatch<TextSegment> evidencia : evidencias) {
            TextSegment segmento = evidencia.embedded();
            String nome = segmento.metadata().getString("file_name");
            contexto.append("[Documento ").append(indice++).append(": ")
                    .append(nome == null || nome.isBlank() ? "documento do RAG" : textoLimitado(nome, 200))
                    .append("; relevância ").append(String.format(Locale.ROOT, "%.2f", evidencia.score()))
                    .append("]\n").append(textoLimitado(segmento.text(), 5000)).append("\n\n");
        }
        return contexto.toString();
    }

    private String textoLimitado(String texto, int maximo) {
        if (texto == null) return "";
        String limpo = texto.replace("\u0000", " ").trim();
        return limpo.length() <= maximo ? limpo : limpo.substring(0, maximo);
    }
}
