package com.devopsclassroom.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Comparator;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

/**
 * Normaliza documentos comuns para PDF usando o LibreOffice em modo headless.
 * Cada conversão usa diretórios e perfil isolados para permitir uploads concorrentes.
 */
@Service
public class DocumentConversionService {

    private static final long TAMANHO_MAXIMO = 25L * 1024 * 1024;
    private static final Duration TEMPO_MAXIMO = Duration.ofSeconds(45);
    private static final Set<String> EXTENSOES_CONVERSIVEIS = Set.of(
            // Microsoft Office e OpenDocument
            "doc", "docx", "docm", "dot", "dotx", "odt", "ott", "rtf",
            "xls", "xlsx", "xlsm", "xlt", "ods", "ots", "csv",
            "ppt", "pptx", "pptm", "pps", "ppsx", "odp", "otp",
            // Formatos de texto/documento usuais que o LibreOffice importa
            "txt", "md", "markdown", "html", "htm", "xml", "fodt", "fods", "fodp"
    );

    @Value("${document.conversion.command:soffice}")
    private String command;

    public boolean suportaPdfOuConversao(String nomeArquivo) {
        String extensao = extensao(nomeArquivo);
        return "pdf".equals(extensao) || EXTENSOES_CONVERSIVEIS.contains(extensao);
    }

    public boolean precisaConversao(String nomeArquivo) {
        return !"pdf".equals(extensao(nomeArquivo));
    }

    public DocumentoPdf converterParaPdf(byte[] conteudo, String nomeArquivo) {
        if (conteudo == null || conteudo.length == 0) {
            throw new IllegalArgumentException("O documento está vazio.");
        }
        if (conteudo.length > TAMANHO_MAXIMO) {
            throw new IllegalArgumentException("O documento deve ter no máximo 25 MB para conversão.");
        }

        String extensao = extensao(nomeArquivo);
        if ("pdf".equals(extensao)) {
            return new DocumentoPdf(conteudo, nomeArquivo == null || nomeArquivo.isBlank() ? "documento.pdf" : nomeArquivo);
        }
        if (!EXTENSOES_CONVERSIVEIS.contains(extensao)) {
            throw new IllegalArgumentException("Formato não suportado. Envie PDF, Word, Excel, PowerPoint, OpenDocument, RTF, TXT, CSV ou HTML.");
        }

        Path diretorioTemporario = null;
        try {
            diretorioTemporario = Files.createTempDirectory("devopsclassroom-office-" + UUID.randomUUID() + "-");
            Path entrada = Files.createDirectory(diretorioTemporario.resolve("entrada"));
            Path saida = Files.createDirectory(diretorioTemporario.resolve("saida"));
            Path perfil = Files.createDirectory(diretorioTemporario.resolve("perfil-libreoffice"));
            Path log = diretorioTemporario.resolve("conversao.log");
            Path arquivoEntrada = entrada.resolve("documento." + extensao);
            Files.write(arquivoEntrada, conteudo);

            ProcessBuilder builder = new ProcessBuilder(
                    command,
                    "--headless", "--nologo", "--nodefault", "--nofirststartwizard",
                    "-env:UserInstallation=" + perfil.toUri(),
                    "--convert-to", "pdf",
                    "--outdir", saida.toString(),
                    arquivoEntrada.toString()
            ).redirectErrorStream(true).redirectOutput(log.toFile());

            Process processo;
            try {
                processo = builder.start();
            } catch (IOException e) {
                throw new IllegalStateException("O conversor LibreOffice não está instalado ou não pôde ser iniciado.", e);
            }
            boolean terminou;
            try {
                terminou = processo.waitFor(TEMPO_MAXIMO.toSeconds(), TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                processo.destroyForcibly();
                Thread.currentThread().interrupt();
                throw new IllegalStateException("A conversão do documento foi interrompida.", e);
            }
            if (!terminou) {
                processo.destroyForcibly();
                throw new IllegalStateException("A conversão excedeu o limite de 45 segundos.");
            }
            Path arquivoPdf = saida.resolve("documento.pdf");
            if (processo.exitValue() != 0 || !Files.isRegularFile(arquivoPdf) || Files.size(arquivoPdf) == 0) {
                String detalhe = Files.exists(log) ? Files.readString(log) : "sem detalhes do LibreOffice";
                throw new IllegalArgumentException("Não foi possível converter este arquivo para PDF. " + limitar(detalhe, 400));
            }
            byte[] pdf = Files.readAllBytes(arquivoPdf);
            if (pdf.length < 5 || pdf[0] != '%' || pdf[1] != 'P' || pdf[2] != 'D' || pdf[3] != 'F' || pdf[4] != '-') {
                throw new IllegalArgumentException("O conversor não produziu um PDF válido para este arquivo.");
            }
            return new DocumentoPdf(pdf, nomePdf(nomeArquivo));
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao preparar a conversão do documento.", e);
        } finally {
            removerTemporarios(diretorioTemporario);
        }
    }

    private String extensao(String nomeArquivo) {
        if (nomeArquivo == null) return "";
        String seguro = nomeArquivo.replace('\\', '/');
        int separador = seguro.lastIndexOf('/');
        String base = separador >= 0 ? seguro.substring(separador + 1) : seguro;
        int ponto = base.lastIndexOf('.');
        return ponto < 0 || ponto == base.length() - 1 ? "" : base.substring(ponto + 1).toLowerCase(Locale.ROOT);
    }

    private String nomePdf(String nomeArquivo) {
        if (nomeArquivo == null || nomeArquivo.isBlank()) return "documento.pdf";
        String base = nomeArquivo.replace('\\', '/');
        int separador = base.lastIndexOf('/');
        if (separador >= 0) base = base.substring(separador + 1);
        int ponto = base.lastIndexOf('.');
        if (ponto > 0) base = base.substring(0, ponto);
        return base + ".pdf";
    }

    private String limitar(String texto, int maximo) {
        if (texto == null) return "";
        String limpo = texto.replaceAll("[\\r\\n\\t]+", " ").trim();
        return limpo.length() <= maximo ? limpo : limpo.substring(0, maximo);
    }

    private void removerTemporarios(Path raiz) {
        if (raiz == null || !Files.exists(raiz)) return;
        try (Stream<Path> caminhos = Files.walk(raiz)) {
            caminhos.sorted(Comparator.reverseOrder()).forEach(caminho -> {
                try {
                    Files.deleteIfExists(caminho);
                } catch (IOException ignored) {
                    // A limpeza best-effort não mascara o resultado da conversão.
                }
            });
        } catch (IOException ignored) {
            // A limpeza best-effort não mascara o resultado da conversão.
        }
    }

    public record DocumentoPdf(byte[] conteudo, String nomeArquivo) {}
}
