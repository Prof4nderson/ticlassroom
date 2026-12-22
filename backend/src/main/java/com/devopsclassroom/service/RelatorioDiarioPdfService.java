package com.devopsclassroom.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.graphics.state.PDExtendedGraphicsState;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.util.Matrix;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class RelatorioDiarioPdfService {
    private static final float MARGIN = 42;
    private static final float PAGE_WIDTH = PDRectangle.A4.getWidth();
    private static final float CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
    private static final float ROW_HEIGHT = 19;
    private static final float TABLE_HEADER_HEIGHT = 25;

    // Colunas fixas: Aluno, presenças em tempos, faltas em tempos, frequência, média e situação.
    private static final float[] COL_WIDTHS = {190, 48, 52, 62, 58, 90};
    private static final String[] COL_LABELS = {"Aluno", "Pres. tempos", "Faltas tempos", "Freq.", "Média", "Situação"};

    public byte[] gerar(Map<String, Object> diario) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PdfPage pdf = novaPagina(document, false);
            Map<String, Object> turma = diario.get("turma") instanceof Map<?, ?> m
                    ? (Map<String, Object>) m : Map.of();

            pdf.y = cabecalho(pdf.stream, pdf.y, false);
            pdf.y = texto(pdf.stream, "Relatório emitido em " + LocalDateTime.now()
                    .format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")), MARGIN, pdf.y - 14, 8.5f, false, COR_CINZA);
            pdf.y = texto(pdf.stream, "Turma: " + valor(turma.get("nome"), valor(turma.get("codigo"), "—")), MARGIN, pdf.y - 20, 11, true, COR_TEXTO);
            pdf.y = texto(pdf.stream, "Curso: " + valor(turma.get("curso"), "—")
                    + "   Professor: " + valor(turma.get("professor"), "—"), MARGIN, pdf.y - 15, 9.5f, false, COR_TEXTO);
            pdf.y = texto(pdf.stream, "Aulas realizadas: " + valor(diario.get("totalAulasRealizadas"), "0"), MARGIN, pdf.y - 16, 9.5f, false, COR_TEXTO);
            pdf.y = texto(pdf.stream, "Tempos realizados: " + valor(diario.get("totalTemposRealizados"), "0"), MARGIN, pdf.y - 15, 9.5f, false, COR_TEXTO);
            pdf.y = texto(pdf.stream, "Ciclo: " + valor(diario.get("cicloNome"), "Todos os ciclos"), MARGIN, pdf.y - 15, 9.5f, false, COR_TEXTO);
            pdf.y -= 18;
            pdf.y = texto(pdf.stream, "CONSOLIDADO DA TURMA", MARGIN, pdf.y, 11, true, COR_AZUL_ESCURO);
            pdf.y -= 10;
            desenharCabecalhoTabela(pdf.stream, pdf.y);
            pdf.y -= TABLE_HEADER_HEIGHT;

            List<?> resumo = diario.get("resumo") instanceof List<?> lista ? lista : List.of();
            for (Object raw : resumo) {
                if (!(raw instanceof Map<?, ?> item)) continue;
                if (pdf.y < 90) {
                    pdf.stream.close();
                    pdf = novaPagina(document, true);
                    desenharCabecalhoTabela(pdf.stream, pdf.y);
                    pdf.y -= TABLE_HEADER_HEIGHT;
                }
                desenharLinhaTabela(pdf.stream, pdf.y, item);
                pdf.y -= ROW_HEIGHT;
            }

            if (pdf.y < 125) {
                pdf.stream.close();
                pdf = novaPagina(document, true);
            } else {
                pdf.y -= 25;
            }
            pdf.y = texto(pdf.stream, "AULAS", MARGIN, pdf.y, 11, true, COR_AZUL_ESCURO);
            pdf.y -= 9;
            List<?> aulas = diario.get("aulas") instanceof List<?> lista ? lista : List.of();
            for (Object raw : aulas) {
                if (!(raw instanceof Map<?, ?> aula)) continue;
                if (pdf.y < 70) {
                    pdf.stream.close();
                    pdf = novaPagina(document, true);
                }
                String titulo = valor(aula.get("titulo"), "Aula");
                String data = valor(aula.get("dataAula"), "sem data");
                float linhaY = pdf.y - 15;
                texto(pdf.stream, limitar(titulo, 72), MARGIN, linhaY, 8.5f, false, COR_TEXTO);
                texto(pdf.stream, data, MARGIN + 330, linhaY, 8.5f, false, COR_CINZA);
                pdf.y = linhaY;
            }

            List<?> trabalhos = diario.get("trabalhos") instanceof List<?> lista ? lista : List.of();
            if (!trabalhos.isEmpty()) {
                if (pdf.y < 110) { pdf.stream.close(); pdf = novaPagina(document, true); }
                pdf.y -= 18;
                pdf.y = texto(pdf.stream, "TRABALHOS E ENTREGAS", MARGIN, pdf.y, 11, true, COR_AZUL_ESCURO);
                pdf.y -= 8;
                for (Object raw : trabalhos) {
                    if (!(raw instanceof Map<?, ?> trabalho)) continue;
                    if (pdf.y < 70) { pdf.stream.close(); pdf = novaPagina(document, true); }
                    String tituloTrabalho = valor(trabalho.get("titulo"), "Trabalho");
                    String progresso = valor(trabalho.get("entregasRecebidas"), "0") + " entregue(s), "
                            + valor(trabalho.get("pendentes"), "0") + " pendente(s)";
                    pdf.y = texto(pdf.stream, limitar(tituloTrabalho + " — " + progresso, 100), MARGIN, pdf.y - 14, 8.5f, true, COR_TEXTO);
                    Object rawEntregas = trabalho.get("entregas");
                    if (rawEntregas instanceof List<?> lista) {
                        for (Object rawEntrega : lista) {
                            if (!(rawEntrega instanceof Map<?, ?> entrega)) continue;
                            if (pdf.y < 55) { pdf.stream.close(); pdf = novaPagina(document, true); }
                            String nota = entrega.get("pontuacao") == null ? "aguardando correção" : "nota " + entrega.get("pontuacao") + "/" + valor(trabalho.get("pontuacaoMaxima"), "—");
                            String linha = "• " + valor(entrega.get("alunoNome"), "Aluno") + " — " + valor(entrega.get("enviadoEm"), "sem data") + " — " + nota;
                            pdf.y = texto(pdf.stream, limitar(linha, 118), MARGIN + 10, pdf.y - 12, 7.5f, false, COR_CINZA);
                        }
                    }
                    pdf.y -= 4;
                }
            }
            rodape(pdf.stream);
            pdf.stream.close();
            document.save(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Não foi possível gerar o PDF do diário", e);
        }
    }

    private PdfPage novaPagina(PDDocument document, boolean continuacao) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);
        PDPageContentStream stream = new PDPageContentStream(document, page);
        PdfPage pdf = new PdfPage(page, stream);
        pdf.y = continuacao ? cabecalho(stream, 800, true) - 22 : 800;
        return pdf;
    }

    private float cabecalho(PDPageContentStream stream, float y, boolean continuacao) throws IOException {
        float topo = y;
        desenharLogo(stream, MARGIN, topo - 3);
        float xTexto = MARGIN + 38;
        texto(stream, "TI Classroom", xTexto, topo - 4, 16, true, COR_AZUL_ESCURO);
        texto(stream, "Gerenciamento inteligente de aulas", xTexto, topo - 22, 8.5f, false, COR_CINZA);
        stream.setStrokingColor(COR_AZUL);
        stream.setLineWidth(1.2f);
        stream.moveTo(MARGIN, topo - 40);
        stream.lineTo(PAGE_WIDTH - MARGIN, topo - 40);
        stream.stroke();
        float tituloY = topo - 64;
        if (continuacao) {
            texto(stream, "DIÁRIO DE CLASSE — continuação", MARGIN, tituloY, 11, true, COR_AZUL_ESCURO);
        } else {
            texto(stream, "DIÁRIO DE CLASSE", MARGIN, tituloY, 15, true, COR_TEXTO);
        }
        return tituloY;
    }

    private void desenharLogo(PDPageContentStream stream, float x, float y) throws IOException {
        // Logo vetorial: bloco azul com marca TI, sem depender de arquivo externo.
        stream.setNonStrokingColor(COR_AZUL);
        stream.addRect(x, y - 29, 30, 30);
        stream.fill();
        stream.setNonStrokingColor(COR_CIANO);
        stream.addRect(x + 5, y - 24, 20, 3);
        stream.fill();
        texto(stream, "TI", x + 4.5f, y - 20, 12, true, java.awt.Color.WHITE);
    }

    private void desenharCabecalhoTabela(PDPageContentStream stream, float top) throws IOException {
        float x = MARGIN;
        stream.setNonStrokingColor(COR_AZUL_CLARO);
        stream.addRect(MARGIN, top - TABLE_HEADER_HEIGHT, CONTENT_WIDTH, TABLE_HEADER_HEIGHT);
        stream.fill();
        stream.setStrokingColor(COR_AZUL);
        stream.setLineWidth(.6f);
        stream.addRect(MARGIN, top - TABLE_HEADER_HEIGHT, CONTENT_WIDTH, TABLE_HEADER_HEIGHT);
        stream.stroke();
        for (int i = 0; i < COL_WIDTHS.length; i++) {
            texto(stream, COL_LABELS[i], alinhamento(x, COL_WIDTHS[i], COL_LABELS[i], 8.5f, i == 0), top - 16, 8.5f, true, COR_AZUL_ESCURO);
            x += COL_WIDTHS[i];
            if (i < COL_WIDTHS.length - 1) {
                stream.moveTo(x, top - TABLE_HEADER_HEIGHT);
                stream.lineTo(x, top);
                stream.stroke();
            }
        }
    }

    private void desenharLinhaTabela(PDPageContentStream stream, float top, Map<?, ?> item) throws IOException {
        float bottom = top - ROW_HEIGHT;
        float x = MARGIN;
        stream.setStrokingColor(COR_BORDA);
        stream.setLineWidth(.35f);
        stream.addRect(MARGIN, bottom, CONTENT_WIDTH, ROW_HEIGHT);
        stream.stroke();
        String[] valores = {
                limitar(valor(item.get("nome"), "—"), 34),
                valor(item.get("presencas"), "0"),
                valor(item.get("faltas"), "0"),
                limitar(valor(item.get("frequencia"), "0") + "%", 9),
                limitar(valor(item.get("media"), "0"), 8),
                limitar(valor(item.get("situacao"), "—"), 15)
        };
        for (int i = 0; i < COL_WIDTHS.length; i++) {
            float fontSize = 8;
            float textX = i == 0 ? x + 5 : alinhamento(x, COL_WIDTHS[i], valores[i], fontSize, false);
            texto(stream, valores[i], textX, bottom + 6, fontSize, false, COR_TEXTO);
            x += COL_WIDTHS[i];
            if (i < COL_WIDTHS.length - 1) {
                stream.moveTo(x, bottom);
                stream.lineTo(x, top);
                stream.stroke();
            }
        }
    }

    private float alinhamento(float x, float largura, String valor, float tamanho, boolean esquerda) throws IOException {
        if (esquerda) return x + 5;
        float comprimento = PDType1Font.HELVETICA_BOLD.getStringWidth(normalizar(valor)) / 1000f * tamanho;
        return x + Math.max(4, (largura - comprimento) / 2);
    }

    private void rodape(PDPageContentStream stream) throws IOException {
        stream.setStrokingColor(COR_BORDA);
        stream.setLineWidth(.5f);
        stream.moveTo(MARGIN, 35);
        stream.lineTo(PAGE_WIDTH - MARGIN, 35);
        stream.stroke();
        texto(stream, "TI Classroom - Gerenciamento inteligente de aulas", MARGIN, 22, 7.5f, false, COR_CINZA);
    }

    private float texto(PDPageContentStream stream, String valor, float x, float y, float tamanho,
                        boolean negrito, java.awt.Color cor) throws IOException {
        stream.beginText();
        stream.setNonStrokingColor(cor);
        stream.setFont(negrito ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA, tamanho);
        stream.newLineAtOffset(x, y);
        stream.showText(normalizar(valor));
        stream.endText();
        return y;
    }

    private String valor(Object value, String padrao) { return value == null ? padrao : String.valueOf(value); }

    private String limitar(String value, int tamanho) {
        return value.length() <= tamanho ? value : value.substring(0, Math.max(1, tamanho - 3)) + "...";
    }

    private String normalizar(String value) {
        return Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .replace("—", "-").replace("–", "-");
    }

    private static final java.awt.Color COR_AZUL = new java.awt.Color(37, 99, 235);
    private static final java.awt.Color COR_CIANO = new java.awt.Color(34, 211, 238);
    private static final java.awt.Color COR_AZUL_ESCURO = new java.awt.Color(30, 64, 175);
    private static final java.awt.Color COR_AZUL_CLARO = new java.awt.Color(219, 234, 254);
    private static final java.awt.Color COR_TEXTO = new java.awt.Color(31, 41, 55);
    private static final java.awt.Color COR_CINZA = new java.awt.Color(107, 114, 128);
    private static final java.awt.Color COR_BORDA = new java.awt.Color(203, 213, 225);

    private static class PdfPage {
        private final PDPage page;
        private final PDPageContentStream stream;
        private float y;

        private PdfPage(PDPage page, PDPageContentStream stream) {
            this.page = page;
            this.stream = stream;
        }
    }
}
